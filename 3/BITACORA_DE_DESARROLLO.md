## 2026-12-01 — Inicio efectivo del motor COMPRENSIÓN-30

**Corrección de decisión:** el orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 regula la aceptación integrada; no impide el desarrollo paralelo de analizadores de Área 3. Se deja sin efecto la instrucción anterior de esperar sin ampliar el motor. Área 3 trabaja únicamente en interpretación; no modifica las áreas 1/2 ni asume ingesta/runtime.

**Implementación publicada:**
- Nuevo `src/narrative-signal-analysis.ts`: léxicos propios explícitos para los 30 idiomas; detección de candidatos de acción, habla, temporalidad, negación, pronombres y spans de diálogo entre comillas.
- Evidencia exacta por señal con offsets UTF-16, documentId/revision y abstenciones/limitaciones declaradas.
- Export público desde `src/index.ts`.
- Pruebas en `tests/narrative-signal-analysis.test.mjs`: catálogo de 30 idiomas, evidencia exacta, español, árabe, chino, japonés y tailandés, límites y entradas inválidas.

**Límite:** es el primer analizador léxico conservador, no un intérprete semántico completo. No resuelve personajes, correferencia, causalidad ni contradicciones. Fixtures sintéticos propios no son corpus real ni validación lingüística. No se ejecutó typecheck/build/test local ni se dispone aún de resultado CI; queda pendiente verificarlo.

## 2026-12-01 — Verificación de puertas previas y bloqueo honesto de COMPRENSIÓN-30

**Objetivo:** decidir la siguiente tarea de Área 3 a partir de la arquitectura maestra y evidencia vigente de las áreas productoras, evitando ampliar trabajo secundario antes de las fases obligatorias.

**Revisión:** Área 1 declara catálogo/recorrido smoke 30/30, pero aceptación integral RUNTIME-30 pendiente. Área 2 declara G-EXTRACT-30 0/30, corpus literario/dialogal humano recibido 0 e interpretación bloqueada. La arquitectura fija RUNTIME-30 → DATA-30 → COMPRENSIÓN-30. No se asume que un smoke test o CI técnica supere una puerta lingüística/de adquisición.

**Decisión:** Área 3 no añade nuevos analizadores narrativos ni incrementa el contador COMPRENSIÓN-30. Se registra el bloqueo y sus criterios de desbloqueo en `docs/BLOQUEO_COMPRENSION_30_PUERTAS_PREVIAS.md`. Se conserva el código ya implementado como disponible/no validado en 30 idiomas.

**Alcance de cambios:** solo documentación de `3/`; no se modificaron carpetas 1 ni 2, no se descargaron fuentes ni se añadieron dependencias.

**Validación:** comprobación estática de archivos versionados. No se ejecutaron pruebas de código porque no se modificó código. Esta revisión no inspecciona datos privados ni sustituye CI de las áreas productoras.

**Siguiente paso:** revisar los estados/contratos de Área 1 y Área 2 cuando se actualicen; iniciar integración de comprensión únicamente cuando ambas puertas estén demostradas y los DTOs versionados estén disponibles.

## 2026-12-01 — Puente de hallazgos editoriales hacia coherencia global

**Objetivo:** elevar la demo de coherencia global desde un DTO de observaciones fabricadas en el script a un recorrido que pruebe la conversión del modelo editorial público.

**Cambios:** el script crea dos `EngineFinding<EditorialFindingValue>` mediante `createEditorialFinding`, con estado `supported`, categoría `character-continuity`, evidencia textual exacta, IDs de sujeto y orden cronológico. Después llama a `adaptEditorialFindingsForGlobalCoherence` y verifica que se obtengan dos observaciones y cero omisiones. El anfitrión añade una relación `contradicts` explícita y ejecuta la operación mediante el executor y el registro real de handlers. La prueba verifica el productor `demo-editorial-findings-adapter-v1` y las métricas/señal resultantes.

**Archivos:** `scripts/run-global-coherence-demo.mjs`, `tests/literary-global-coherence-demo.test.mjs`, `docs/DEMO_EJECUTABLE_COHERENCIA_GLOBAL.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`.

**Commits:** `2eaf73f2af790bd3af9cd59ea9fda8bccc0f05ef`, `b7548c4f2bbc6444ed7175977ad2acd352f9f456`, `6dcd862d8bf0f308d3618f27667ac21c88fa9891`.

**Validación:** no ejecutada en esta sesión. No hay evidencia de npm test/CI para esta tanda. El texto y los hallazgos son fixtures sintéticos originales; no son corpus ni extracción automática. La relación contradictoria sigue siendo anotación explícita, no inferencia del auditor.

**Siguiente paso:** ejecutar la prueba en Actions o checkout; después incorporar DTOs reales de productores de Área 2 cuando existan, sin inventar identidades/eventos ni importar código de otra carpeta.

## 2026-12-01 — Revisión estática y corrección de offsets

Antes de cerrar la tanda se revisó el contrato interno del helper `add()`. Se detectó que suma `baseOffset` al almacenar evidencia, por lo que el escáner de delimitadores debía enviar offsets relativos. Se corrigió para no duplicar el desplazamiento y se tipó el mapeo inverso como tuplas readonly. Commits: `2ee65f73e9aab85f36955c35d7e025bcb0225e58` y `ef44c36c56e2da00447fe447a92ab8df7c6dad01`. Esta fue una revisión estática; no sustituye la ejecución de typecheck/tests.

## 2026-12-01 — Reglas de integridad de delimitadores en 30 idiomas

**Objetivo:** añadir una capacidad editorial determinista y conservadora que pueda ejecutarse con cualquiera de los 30 códigos de idioma, sin dependencias funcionales externas.

**Implementación:** `src/text-quality.ts` incorpora `unmatched-closing-delimiter` y `unclosed-opening-delimiter`. El algoritmo recorre puntos de código, mantiene una pila de aperturas y exige que el cierre corresponda al elemento superior. La evidencia se expresa en offsets UTF-16 absolutos, incluidos offsets base. La versión del analizador sube a 0.3.0.

**Cobertura de pares:** ASCII (), [], {}; full-width （）, ［］, ｛｝; CJK 【】, 〔〕, 〖〗, 〘〙, 〚〛, 「」, 『』, 《》, 〈〉; árabe ﴿﴾.

**Abstenciones:** no inspecciona comillas ASCII/curvas ni < y > ASCII por ambigüedad con apóstrofos, citas, contracciones y expresiones. No genera reemplazos, inserciones ni edita el manuscrito. Los hallazgos son candidatos informativos.

**Pruebas añadidas:** `tests/text-quality.test.mjs` cubre delimitador abierto/cerrado, evidencia exacta tras emoji (offset UTF-16), anidamiento, pares CJK/árabes, desajuste `([)]` y humo sobre los 30 códigos. Las pruebas están escritas, pero no se ejecutaron en esta sesión.

**Dependencias:** ninguna nueva; solo código propio y primitivas ya existentes.

**Commits de implementación:** `8f44263f33bec20f57e0e8bcb5dc5cc89bda7628`, `4ec63e28007e9fa4fa201c3a729aff3c6ca59a79`, `bcec15af15683c68582589646913d34733348186`.

**Pendiente:** comprobar CI/typecheck/build/test; corregir errores observados antes de declarar validada la capacidad.

## 2026-12-01 — Demo ejecutable de coherencia global

**Objetivo:** cerrar una brecha de demostración ejecutable de Área 3, usando un handler ya integrado sin duplicar analizadores ni consumir dependencias externas.

**Archivos creados/modificados (todos dentro de `3/`):**
- `scripts/run-global-coherence-demo.mjs` — escenario reproducible que pasa por executor, resolución del snapshot y registro integrado.
- `tests/literary-global-coherence-demo.test.mjs` — prueba E2E local del pipeline y de la señal de contradicción explícitamente anotada.
- `docs/DEMO_EJECUTABLE_COHERENCIA_GLOBAL.md` — especificación de ejecución, criterios y limitaciones.
- `package.json` — comando `demo:coherence`.

**Diseño:** dos observaciones apoyadas por fragmentos exactos del snapshot español, pertenecientes a auditorías distintas, conectadas por una relación `contradicts`. La demo comprueba la composición del pipeline, no descubre automáticamente los hechos ni decide si la contradicción es un error narrativo.

**Pruebas:** añadida la prueba `literary-global-coherence-demo.test.mjs`. No ejecutada en esta sesión: no hay checkout local del repositorio ni ejecución npm disponible mediante el conector GitHub. Pendiente resultado CI tras los commits publicados. No afirmar PASS hasta verificar Actions.

**Originalidad y datos:** texto de escenario escrito desde cero para QA y marcado/documentado como sintético. No es corpus humano, gold ni muestra de terceros. No cambia los contadores de corpus o de cobertura de idioma.

**Commits publicados:** `fceb6fc55f92df65be58bcda116860ef93e8d252` (script), `895676bd03e9022dd0788a49bcd3aec11586be2a` (test), `600e3c0675ecf670706a354cb6bc782299901bd1` (documentación), `6997f9e592c67200e5abaffde94d3630f5581058` (comando npm).

**Siguiente paso:** verificar CI del último commit y corregir cualquier fallo; después ampliar el escenario con DTOs narrativos reales de Área 2 cuando estén disponibles y aprobados, manteniendo la prohibición de importar código fuente de otra carpeta.

### 2026-12-01 — Directriz permanente para priorizar inclusión efectiva de los 30 idiomas

- Se creó `docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md` como instrucción rectora para futuras sesiones.
- Se colocó el enlace/directriz al principio de `README.md`, `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md` y `ESTADO_Y_PROGRESO.md`.
- Se actualizó `PLAN_DE_TRABAJO.md` con tareas P0 de producción de textos en 30/30 idiomas y cobertura específica de 97 variantes.
- Regla central: cada lote sintético debe incluir los 30 idiomas con textos originales redactados directamente en cada lengua; las variantes regionales requieren contenido propio. Infraestructura secundaria queda subordinada a producción multilingüe.
- Se fijó la separación de contadores: sintético, regional producido, revisado, humano recibido, bytes verificados y admitido.
- Estado de partida: 60 textos sintéticos originales en batch-001 (2 por idioma); las 97 adaptaciones regionales siguen como tareas, no textos producidos; corpus humano auténtico admitido 0.
- La primera CI detectó una aserción de longitud incorrecta para CJK; se corrigió en commit `61083546`. La nueva ejecución debe confirmarse antes de declarar el lote validado.
- La prioridad no se considera satisfecha por más módulos, pruebas de infraestructura o documentación: exige contenido lingüístico real y cobertura demostrable 30/30 y por variante.

### 2026-11-30 — Revalidación CI del HEAD y persistencia del bloqueo externo

- HEAD documental `8ba7e01dc3fff2454ed6d61b06e57654010128c9`: Área 3 [#46550857788](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550857788) terminó **SUCCESS** (typecheck, build y tests).
- Área 2→3 [#46550857851](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550857851): typecheck/build, suite Área 3 e integración real pasaron; volvió a fallar la suite unitaria de Área 2 por el escáner de imports (`], key:`) en `2/src/verbal-ellipsis-candidates.ts`. No se modifica Área 2.
- Integración global [#46550857475](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550857475): typecheck/build y suite Área 1 pasaron; suite Área 2 volvió a fallar. En la última consulta aún ejecutaba los pasos restantes de Área 3/integración.

### 2026-11-30 — Resultado de integraciones cruzadas posteriores

- **Área 3:** workflow [#46550716112](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550716112), commit `f8619e3e42dfdfb34739061f2ee4efb251831f17`, terminó **SUCCESS**.
- **Integración real Área 2→3:** el paso de integración real y la suite de Área 3 terminaron SUCCESS, pero el workflow [#46550716119](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550716119) quedó FAILURE por una prueba unitaria de Área 2: `2/src/verbal-ellipsis-candidates.ts` fue interpretado por el escáner de imports como si contuviera el especificador externo `], key:`. Typecheck/build de ambas áreas pasó. No se modificó Área 2; el fallo pertenece a su test de política de imports.
- **Integración global:** [#46550627567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627567) falló en el mismo test de Área 2. Área 1 y Área 3 unit tests y la integración real de contratos pasaron; typecheck/build de las tres áreas pasó.
- **Acción:** se documenta el bloqueo y se deja a Área 2 corregir su scanner/test. No se modifica fuera de `3/`.

### 2026-11-30 — Fuente ONU clasificada para evaluación paralela

- Se incorporó al registro la fuente United Nations Parallel Corpus: registros oficiales/documentos parlamentarios declarados de dominio público, seis idiomas oficiales, traducciones humanas alineadas por oración y cobertura temporal 1990–2014.
- Se limita explícitamente a candidato para evaluación de alineación/traducción; las versiones traducidas no cuentan como producción monolingüe original para el umbral de corpus. No se descargó ni incorporó. Derechos, release y metadatos deben revisarse antes de uso.
- La consulta de la ficha oficial también sirve para identificar un posible subcorpus de evaluación en ar/zh/en/fr/ru/es, pero no cambia el conteo de adquisición 0/30.

### 2026-11-30 — CI de Área 3 para el HEAD de documentación

- Área 3 SUCCESS en commit `2d7b8d14cb870ffd7bd9619597f9f862db8394ff`: [workflow #46550627608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627608). Typecheck y build/tests aprobados.
- Las integraciones cruzadas para ese HEAD seguían en ejecución al momento de la consulta; no se declara éxito global.

### 2026-11-30 — CI final del evaluador gold y readiness de corpus

- **Área 3:** [workflow #46550535186](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550535186), commit `b1a4151dd3ba30805f4133546d16ec975e4a94cf`, terminó **SUCCESS**: typecheck y build/tests aprobados.
- El workflow incluye la nueva puerta de readiness de corpus y el evaluador de interpretación gold por idioma/fenómeno, además de la suite preexistente.
- Los workflows de integración global y Área 2→3 para el mismo commit seguían en ejecución en la última consulta; se registrarán por separado si finalizan.
- La validación es técnica con fixtures sintéticos; corpus reales acreditados y métricas de interpretación reales siguen 0/30/no disponibles.

### 2026-11-30 — CI de la evaluación gold multilingüe aprobada

- **Área 3:** workflow [#46550447294](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550447294) en commit `8474691b916513b2aeb84cdf8b78070f6a4f920e` terminó **SUCCESS**. Typecheck y build/tests aprobaron, incluyendo las suites nuevas de readiness de corpus y evaluación gold por idioma/fenómeno.
- **Correcciones verificadas:** el agregador usa un tipo explícito para los grupos de métricas; el estado `not-evaluated` se conserva cuando no hay gold; la aserción de readiness coincide con el texto de limitaciones.
- **Integración cruzada:** los workflows de Área 2→3 y contrato global del mismo commit seguían en ejecución en la última consulta; no se declara su resultado.
- **Alcance:** CI acredita compilación y reglas del evaluador sobre fixtures sintéticos; no hay corpus real recibido ni métricas lingüísticas reales.

### 2026-11-30 — Corrección de tipado del evaluador gold

- CI de Área 3 para el commit `03a74c756d58f540c9af433ce79f81166aae7c1f` encontró un error TypeScript al inferir el array vacío de grupos como `never[]` en el agregador por idioma/fenómeno.
- Se declaró explícitamente el tipo del grupo y su lista de unidades, sin cambiar el algoritmo de métricas: commit `edcc374ae5790cca3030a2d980cfe7853873fffa`.
- El workflow de este commit correctivo debe confirmar typecheck y tests antes de marcar la implementación validada técnicamente.

### 2026-11-30 — Evaluación gold de interpretación por idioma y fenómeno

- **Implementación:** nuevo `src/multilingual-interpretation-evaluation.ts`, exportado en `src/index.ts`. Evalúa predicciones de analizadores propios contra gold adjudicado en test, con match exacto por documento/idioma/fenómeno/etiqueta/span UTF-16.
- **Métricas:** TP/FP/FN, precision, recall, F1, cobertura, abstenciones, candidatos, ambiguos e insuficiencia de evidencia. Mantiene null cuando falta denominador; separa not-evaluated/partial/complete.
- **Controles:** exige original e integridad/derechos/privacidad declarados, dos revisores gold distintos, adjudicación, offsets válidos y unidades analizadas/abstenidas. Prohíbe documentos duplicados en test y predicciones en unidades abstendidas.
- **Pruebas:** nuevo `tests/multilingual-interpretation-evaluation.test.mjs`; fixtures sintéticos únicamente para verificar reglas, cálculos y rechazos.
- **Documentación:** `docs/EVALUACION_INTERPRETACION_MULTILINGUE_GOLD.md`.
- **Límite:** aún no hay corpus real ni gold externo en esta área; no se publican métricas lingüísticas. El evaluador no implementa morfología/sintaxis/semántica ni valida 30 idiomas por sí mismo.

### 2026-11-30 — Ajuste de expectativa textual en prueba de readiness

- El typecheck del commit `c7fb5b3f2e8b325205cd7db55313b91a89ffde8b` pasó. La suite falló en una única aserción que buscaba literalmente una frase distinta a la limitación documentada (`no es una certificación independiente`).
- Se corrigió la expresión de la prueba para comprobar el concepto de certificación independiente sin exigir una redacción diferente. No se cambió el comportamiento del evaluador.
- Commit correctivo de test: `26fa8535e268c6bbd4ebf86819c4e0638e7ea687`. CI de este commit pendiente.

### 2026-11-30 — Corrección detectada por typecheck de la puerta de corpus

- La primera ejecución de CI de Área 3 (#46549903664) encontró dos errores de tipo: el acumulador mutable de registros rechazados no aceptaba los objetos inmutables congelados que se insertaban. Se ajustó la declaración del acumulador para reflejar exactamente `readonly` en sus propiedades y motivos.
- Corrección aplicada en `src/multilingual-corpus-readiness.ts`, commit `c7fb5b3f2e8b325205cd7db55313b91a89ffde8b`. El workflow de Área 3 y los workflows cruzados de ese commit se iniciaron; su resultado queda pendiente hasta consulta posterior.
- No se declara test/build aprobado por el fallo anterior; se espera la ejecución del commit correctivo.

### 2026-11-30 — Puerta estructural de evidencia de corpus para 30 idiomas

- **Inspección de productor:** lectura de `1/src/language-corpus-manifest.ts`, `1/src/language-corpus-evaluation.ts` y documentación asociada, sin modificar Área 1. El esquema LNG-003D 1.1.0 aporta hashes, longitudes, particiones, etiquetas gold, derechos, privacidad, procedencia y revisores, pero no expresa de forma suficiente original-vs-traducción, proveedor vs titular, disponibilidad/custodia del original, adjudicación explícita ni estado de extracción/snapshot por documento.
- **Implementación propia:** nuevo `src/multilingual-corpus-readiness.ts` y exportación pública. Evalúa los 30 códigos y exige umbral de 3 documentos independientes, 2 fuentes/titulares, 2 géneros, tres particiones, original disponible/no traducido, derechos/privacidad aprobados, dos revisores gold distintos y adjudicación, digest original/canónico verificado, extracción completa y referencia de snapshot. Rechaza duplicados, fugas entre particiones y evidencia incompleta.
- **Pruebas:** `tests/multilingual-corpus-readiness.test.mjs`, fixtures sintéticos solo para control de flujo; cubren los 30 perfiles, readiness candidato, traducciones, permisos, revisores, hashes, snapshots, duplicación de obras, particiones, fuentes y géneros.
- **Fuentes:** se investigó Common Corpus. La ficha declara documentos con metadatos de licencia/procedencia y una lista YAML visible con 13 códigos; 12 coinciden con los 30 objetivos. La etiqueta de idioma es automática y la colección describe procesamiento/curación externa, por lo que no es gold ni evidencia de extracción original del Motor Literario. No se descargó ni incorporó. Se documentó en `docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md`.
- **Contrato:** `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md` especifica mapping y gaps a resolver por productor; no se editó carpeta 1.
- **Alcance y honestidad:** el evaluador solo estructura evidencia declarada; no abre originales, recalcula hashes, certifica derechos ni autentica revisores. `candidate-ready` no equivale a VALIDATED-ACQUISITION. Corpus real verificado sigue 0/30; Puerta A abierta.
- **Pruebas CI:** pendientes para los nuevos cambios al registrar esta entrada.
- **Siguiente paso:** CI; luego acordar con Área 1 el DTO completo y obtener el piloto es/zh/ar con originales autorizados.

### 2026-11-30 — Resultado de integración cruzada y bloqueo externo

- **Área 3:** workflow del HEAD documental `a6ac77f782f7dbd3faafd43ad65ab9d7047af77d` completó SUCCESS (typecheck, build y suite de tests): https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46549308179.
- **Integración global:** workflow `46549308153` falló antes de ejecutar suites por errores de sintaxis/typecheck fuera del alcance permitido, en `1/src/language-data-package.ts` (línea 252 carácter inválido y línea 604 template literal sin cerrar). No se modificó Área 1; se requiere corrección por su responsable y repetición de CI.
- **Integración Área 2→3:** seguía en ejecución al registrar esta entrada; no se atribuye resultado.
- **Interpretación:** el éxito de Área 3 confirma la nueva auditoría superficial, no cobertura real 30/30 ni interpretación semántica completa.

### 2026-11-30 — Validación CI del analizador multilingüe superficial

- **CI Área 3:** typecheck y build/tests finalizaron SUCCESS para commit `4d2e364a5cd61a64b770157f9e5bfca11478df7b`. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46549162996.
- **Correcciones incluidas:** el tipo de script observable ya no incluye alias de escritura china no distinguibles por Unicode; las comparaciones obsoletas Hans/Hant se eliminaron. La prueba de mezcla de scripts conserva Han como Hani y detecta Latn adicional. La muestra Urdu usa únicamente caracteres del script árabe.
- **Integración cruzada:** los workflows de integración para el mismo commit seguían en ejecución en la última consulta; no se declara su resultado.
- **Alcance validado:** CI prueba compilación y comportamiento superficial del código; no prueba corpus auténticos ni cobertura lingüística profunda.

### 2026-11-30 — Correcciones de tipado y criterios de licencia del corpus

- **Hallazgo de CI:** el primer typecheck del nuevo perfil superficial falló porque el tipo de scripts observables incluía alias Hans/Hant, aunque el conteo Unicode solo puede observar el bloque Han. Se eliminó esa falsa distinción y se conservó Hani como script observado; simplificado/tradicional sigue siendo una variante que requiere gold externo.
- **Hallazgo de pruebas:** el primer test de mezcla de escrituras reveló que el bloque Han se etiquetaba como Hans por orden del mapa de regex. Se normalizó la observación a Hani, sin duplicar el conteo ni inventar una detección de Hans/Hant.
- **Muestra Urdu:** se corrigió un carácter bengalí accidental en la muestra de humo para que el fixture sea exclusivamente Urdu/árabe.
- **Licencias:** se registró UD 2.19 (402 treebanks/226 lenguas) y su política de licencias por treebank, incluidas restricciones NC y derechos del texto fuente; se documentó que las condiciones de Leipzig deben comprobarse por release y no extrapolarse a fuentes subyacentes. No se descargó ni incorporó material.
- **Pruebas:** la primera ejecución de CI identificó fallos; los cambios anteriores los corrigen. El workflow del commit posterior está en ejecución y todavía no se declara aprobado.

### 2026-11-30 — Primer analizador propio de superficie para 30 idiomas y registro de corpus

- **Objetivo:** comenzar interpretación multilingüe sobre snapshots exactos y avanzar investigación de adquisición real sin falsear cobertura.
- **Fuentes:** se consultó el índice oficial de Universal Dependencies, Leipzig Corpora Collection y OPUS. Se identificaron treebanks UD descritos para es, zh, ar, hi, ur, fa, ta y th; algunos recursos son paralelos, de aprendices o conjuntos pequeños, por lo que su uso debe limitarse al fenómeno/género adecuado. OPUS-100 es English-centric y no es sustituto de corpus nativo equilibrado. Ver registro de fuentes.
- **Implementación:** nuevo `src/multilingual-surface-analysis.ts`, API `analyzeMultilingualSurface`, 30 perfiles con script esperado, dirección, terminadores y modelo de tokenización; conteos de script/letras, mezcla/mismatch, párrafos y abstención. Exportado desde `src/index.ts`. No usa software ni servicios externos.
- **Pruebas:** nuevo `tests/multilingual-surface-analysis.test.mjs`, pruebas para 30 perfiles con muestras sintéticas, escritura compartida, mezcla de scripts, mismatch, RTL, no tokenización por espacios para zh/ja/th, límites y abstención.
- **Documentos:** `docs/INTERPRETACION_SUPERFICIAL_MULTILINGUE.md` y `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`; actualizados instrucciones, plan, estado, prioridad y matriz.
- **Límites:** no es detector de idioma ni motor de morfología, sintaxis o semántica; no identifica variantes, no resuelve script chino simplificado/tradicional y no segmenta CJK/Thai. El script observado es evidencia superficial y puede ser compartido por varias lenguas.
- **Adquisición:** ninguna colección se descargó ni se incorporó; licencias de los corpus varían y deben revisarse individualmente. Datos auténticos completos acreditados siguen 0/30.
- **Pruebas de ejecución:** pendientes de CI; no se afirma compilación ni aprobación hasta recibir el resultado de workflows.
- **Restricción:** cambios limitados a `3/`.
- **Siguiente paso:** CI; luego piloto es/zh/ar con corpus autorizado, Área 1 produce snapshots/digests y revisores validan idioma/variante/script; después ampliar adquisición a los otros 27.

### 2026-11-30 — Plan operativo de adquisición de datos reales en 30 idiomas

- **Objetivo:** pasar de una prioridad general multilingüe a un procedimiento verificable para obtener datos auténticos en los 30 idiomas.
- **Auditoría:** se inspeccionaron `1/src/language-corpus-manifest.ts`, `1/src/language-corpus-evaluation.ts` y sus pruebas. Área 1 ya dispone de validación de manifiestos de corpus, verificación SHA-256 incremental y evaluación de texto canónico. Las pruebas consultadas usan fixtures sintéticos; el manifiesto documenta expresamente que solo valida metadatos y no obtiene archivos ni certifica licencias/revisiones.
- **Resultado de inventario:** en los directorios públicos consultados de Área 1 no se encontró un paquete de corpus auténticos por idioma. Esto no permite inferir que no haya datos en almacenamiento privado no inspeccionado.
- **Decisión:** no generar textos, hashes, licencias ni gold falsos. Definir evidencia mínima: documento auténtico, referencia recuperable, derechos y privacidad aprobados, SHA-256 original/canónico, idioma/variante/script revisados por dos personas, particiones sin fuga y reporte de extracción.
- **Umbral inicial:** 3 documentos independientes por idioma, 2 géneros/registros cuando estén disponibles y 2 fuentes independientes cuando sea posible; test con documento distinto. Es un umbral de adquisición, no garantía de cobertura lingüística.
- **Archivos:** nuevo `docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`; actualizados `INSTRUCCIONES_IA.md`, prioridad, matriz, plan, estado y bitácora.
- **Restricción:** todos los cambios dentro de `3/`; ninguna modificación a Áreas 1 o 2.
- **Pruebas:** no se ejecutaron tests de código; esta tanda es especificación/auditoría documental. CI pendiente para los cambios documentales.
- **Bloqueo real:** para incorporar corpus auténtico hace falta acceso a fuentes autorizadas o a un almacenamiento de corpus del proyecto. Próximo paso es un piloto es/zh/ar con export serializado de Área 1.
- **Estado:** 0/30 idiomas acreditados como adquisición completa en esta revisión; Puerta A abierta y Fase B bloqueada.

## 2026-11-30 — Primer control automático de imports propios

- **Objetivo:** convertir la directriz del propietario en una condición verificable para el código fuente de Área 3.
- **Problema:** la política prohibía dependencias funcionales externas, pero aún no existía una prueba de CI que detectara imports bare en el código fuente.
- **Decisión técnica:** crear un test Node nativo, sin instalar dependencias, que inspecciona recursivamente `src/` y permite únicamente imports relativos propios o módulos nativos explícitos `node:`.
- **Archivos creados/modificados:** `tests/own-code-dependency-policy.test.mjs`, `docs/AUDITORIA_DEPENDENCIAS_PROPIAS.md`, `INSTRUCCIONES_IA.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md` y esta bitácora.
- **Implementación:** detección de imports estáticos, re-exports, imports dinámicos con literal y llamadas CommonJS `require()`; las violaciones informan archivo y especificador.
- **Pruebas añadidas:** dos casos: reconocimiento de imports estáticos/re-exports/dinámicos/CommonJS y barrido real del árbol de fuentes. La ejecución real queda a cargo de CI; no se afirma que pase antes de su resultado.
- **Límites:** no detecta dependencias transitivas de TypeScript, procesos externos, red dinámica, binarios descargados, código copiado ni licencias. No acredita independencia completa de la infraestructura.
- **Revisión de arquitectura:** dispatcher con 32 IDs declarados; registro snapshot-first con 9 handlers directos. La brecha debe mapearse por operación antes de ampliar el registro.
- **Restricción:** todos los cambios dentro de `3/`; no se tocó ninguna otra área.
- **Siguiente paso:** validar CI del guardrail, corregir cualquier falso positivo/negativo y después construir la matriz de cobertura de las 32 operaciones.

# Bitácora de desarrollo — Carpeta 3

Este registro es acumulativo. No borrar entradas anteriores. Una entrada nueva se añade por cada tanda significativa y cada conjunto de cambios.

## Registro inicial — 2026-11-29

- **Objetivo:** establecer el espacio de trabajo autónomo de la IA asignada a la carpeta 3.
- **Estado:** instrucciones, contrato de integración, plan y estado inicial creados.
- **Código funcional:** todavía no acreditado en esta carpeta.
- **Pruebas:** no ejecutadas; esta tanda crea documentación operativa.
- **Restricción:** todas las futuras modificaciones de esta IA deben permanecer dentro de `3/`.
- **Siguiente paso:** auditar el dominio correspondiente del motor principal en modo lectura y comenzar implementación real dentro de esta carpeta.

---

## Plantilla obligatoria para cada avance

### AAAA-MM-DD — Título breve
- **Objetivo:**
- **Problema detectado:**
- **Decisión técnica:**
- **Archivos creados/modificados (solo esta carpeta):**
- **Implementación realizada:**
- **Pruebas añadidas:**
- **Comandos ejecutados:**
- **Resultados reales:**
- **Límites, riesgos y tareas pendientes:**
- **Compatibilidad del contrato:**
- **Commit:**


### 2026-11-29 — Primera implementación del paquete literary-quality
- **Objetivo:** iniciar el paquete autónomo de Carpeta 3 con una capacidad funcional, explícita y verificable.
- **Problema detectado:** el motor anfitrión ya posee analizadores amplios; crear duplicados sin auditoría produciría divergencia. La carpeta carecía de paquete ejecutable y API propia.
- **Decisión técnica:** comenzar con una operación superficial y determinista de calidad textual, con contrato común v1.0.0, evidencia UTF-16 y límites explícitos. La auditoría inicial queda documentada como parcial, no exhaustiva.
- **Archivos creados/modificados (solo esta carpeta):** `README.md`, `package.json`, `tsconfig.json`, `src/contracts.ts`, `src/index.ts`, `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`.
- **Implementación realizada:** adaptador `literaryQualityAdapter`; capacidad `text-quality`; detección de palabras consecutivas repetidas, espacios antes de puntuación, falta de espacio tras puntuación, espacios múltiples e inicio en minúscula; sugerencias opcionales no aplicadas; presupuesto de texto y límite de resultados; resultado parcial con omisiones.
- **Pruebas añadidas:** nueve pruebas Node para evidencia exacta, offsets absolutos, inserción, no mutación, truncamiento, presupuesto, validación, adaptador y determinismo.
- **Comandos ejecutados:** ninguno; no hubo checkout local ni runtime Node accesible en esta sesión.
- **Resultados reales:** archivos publicados en `main`; no se ha verificado typecheck, build ni ejecución de tests. No se afirma que compilen hasta ejecutar CI o validación local.
- **Límites, riesgos y tareas pendientes:** corrector limitado a cinco reglas superficiales; no detecta ortografía general, gramática ni sintaxis. Auditoría anfitriona parcial. Validar regex y tipos en CI. La evidencia para inserción conserva el signo como rango no vacío y guarda el punto de inserción por separado.
- **Compatibilidad del contrato:** estructuras equivalentes a contrato 1.0.0; no se modificó el contrato compartido.
- **Commit:** cambios publicados en una secuencia de commits en `main`; commit previo de registro de estado: `13cba0fc6891df0ee21779bf244728d901bc768b`. La actualización de esta bitácora queda registrada en el commit que contiene este cambio.


### 2026-11-29 — Segunda tanda: robustez de reglas y regresiones UTF-16
- **Objetivo:** mejorar precisión de la revisión superficial y ampliar pruebas de casos límite.
- **Problema detectado:** la regla de repetición no identificaba repeticiones separadas por puntuación (por ejemplo, «No, no»). La regla de espacio tras puntuación podía señalar separadores numéricos de decimales y horas. Faltaba una prueba explícita de offsets tras caracteres astrales.
- **Decisión técnica:** ampliar los separadores admitidos para candidatos de repetición a espacios/coma/punto y coma/dos puntos; excluir separadores de puntuación situados entre dos dígitos; fijar regresiones de offsets UTF-16 con emoji.
- **Archivos modificados:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`.
- **Implementación realizada:** detección de «No, no» y variantes con punto y coma/dos puntos; exclusión de «3,14» y «12:30» en la regla de espacios; offsets absolutos probados conceptualmente contra el modelo UTF-16.
- **Pruebas añadidas:** cuatro pruebas (repetición con puntuación, decimales/horas, offsets tras emoji y evidencia no vacía). Total declarado: 13 pruebas.
- **Comandos ejecutados:** ninguno.
- **Resultados reales:** cambios publicados en `main`; no se ejecutaron TypeScript, build ni pruebas Node. Se consultó el estado de workflows del commit y no se encontraron ejecuciones asociadas. Por tanto, no se afirma que la compilación o pruebas pasen.
- **Límites y pendientes:** el analizador sigue siendo superficial; la detección de repetición con puntuación puede marcar énfasis deliberado. La regla de separadores numéricos es conservadora y no cubre todas las convenciones tipográficas. Ejecutar validaciones localmente antes de ampliar el conjunto.
- **Compatibilidad:** no se cambió el contrato común 1.0.0 ni la firma pública.
- **Commit de código y pruebas:** `a33d727cc87d09849a57a761c26a4c2e2b7033e1`; corrección de expectativas UTF-16 y acceso de prueba: `f99fec483b5610a9305c37e8546c112e1504a770`. La documentación de esta tanda se registra en su commit posterior.


#### Correcciones de revisión dentro de la segunda tanda
- Se corrigió la guarda de separadores numéricos para que examine el carácter anterior y posterior con `\p{N}`; la primera edición de esa guarda no comprobaba correctamente el carácter anterior.
- Se corrigió la expectativa de offsets del caso emoji: el espacio doble de «😀 Hola  mundo» ocupa las unidades UTF-16 [7, 9).
- Se corrigió el acceso a `result.data.findings` en la prueba de repetición; la colección está dentro de `data.findings`.
- **Commits de corrección:** `85d5210119eebf49f6b65c880642e5341b0aabc3`, `e41179d95b0e9c58fb309ab0f1d67ce7d975a046`, `d3753563d4515cdc52d01d1118d1c00bd9c337ac`.
- **Validación:** estas correcciones fueron revisadas leyendo el contenido publicado, pero no se ejecutaron compilador ni pruebas. Se mantiene el estado de validación pendiente.

- **Intento adicional de validación local:** el contenedor informó Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3; se intentó clonar el repositorio para ejecutar la suite, pero la conexión falló por imposibilidad de resolver `github.com`. El paquete declara TypeScript `^5.9.3`, por lo que la versión global disponible tampoco sustituye sin más la versión declarada. No se ejecutó typecheck/build/test.


### 2026-11-29 — Tercera tanda: métricas descriptivas de estilo
- **Objetivo:** incorporar una primera capacidad de análisis de estilo que aporte información estructural cuantificable sin emitir juicios subjetivos.
- **Problema detectado:** el paquete solo ofrecía alertas superficiales; no proporcionaba una visión descriptiva de extensión, distribución de oraciones ni estructura de párrafos.
- **Decisión técnica:** añadir una operación independiente `style-metrics`, invocada explícitamente, sin acoplarla a `text-quality` y sin depender de las otras carpetas.
- **Archivos creados/modificados:** `src/style-metrics.ts`, `src/index.ts`, `tests/style-metrics.test.mjs`, `tests/text-quality.test.mjs`, `docs/ANALISIS_STYLE_METRICS.md`, `README.md`, `package.json`, `src/text-quality.ts`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`.
- **Implementación realizada:** recuento Unicode de palabras; unidades UTF-16; párrafos aproximados por líneas no vacías separadas por líneas vacías; segmentos de oración; mínimo, máximo, media, mediana y conteo de segmentos de más de 30 palabras. Presupuesto máximo de 2.000.000 unidades UTF-16. Versión del paquete actualizada a 0.2.0.
- **Pruebas añadidas:** seis pruebas para distribución conocida, marcas Unicode/apóstrofos, texto vacío, oraciones largas, no mutación y validación de entrada/presupuesto. Total declarado: 19 pruebas (13 de text-quality y 6 de style-metrics).
- **Comandos ejecutados:** ninguno; se mantuvo el impedimento de checkout/instalación de dependencias descrito en la tanda anterior.
- **Resultados reales:** código, pruebas y documentación publicados en `main`; no se afirma que typecheck, build ni tests hayan pasado.
- **Límites y riesgos:** segmentación de oraciones heurística, susceptible a abreviaturas, decimales textuales y puntuación expresiva. Los párrafos se estiman desde líneas vacías; no sustituyen la estructura formal de Carpeta 1. Las métricas no determinan calidad, voz, tono ni ritmo percibido.
- **Compatibilidad del contrato:** conserva la versión 1.0.0; se añade una operación y campos de salida propios sin cambiar contratos comunes.
- **Commit de la primera implementación:** `058638d9bdcd49f5695b2bdf685682e385d73422`; pruebas: `21c8b30cb4532ea03c58865040c0e7e06ca742cf`; integración/versión: `d1df7b15db670ac3729e969e7dbf917eecf45921`; documentación técnica: `41c970b512a98dec29679b653a53f25b58c1fabe`. Los commits de estado y bitácora se publican en esta secuencia.


#### Revisión de límites de oración y validación de formato
- Se reemplazó la segmentación de oraciones basada únicamente en regex por un recorrido explícito que conserva los puntos decimales entre dígitos y agrupa secuencias de signos terminales.
- Se añadió validación en runtime de `sourceFormat`, además de los campos de identidad, idioma y texto.
- Se añadieron dos pruebas: decimales que no deben partir una oración y rechazo de un formato de origen no admitido. La capacidad de métricas cuenta ahora con ocho pruebas; total de paquete: 21.
- Se corrigió la expresión Unicode de dígitos en la guarda decimal. La revisión de código confirma la forma `/\\p{N}/u`; no se ejecutó Node/TypeScript y, por tanto, no se declara validación ejecutada.


### 2026-11-29 — Cuarta tanda: validación de formato y separación entre párrafos
- **Objetivo:** reducir falsos positivos de repetición y hacer coherente la validación de entrada en ambas operaciones.
- **Problema detectado:** la regla de repetición admitía cualquier whitespace entre palabras, por lo que podía unir tokens a través de saltos de línea y confundir el final de un párrafo con repetición consecutiva. Además, `text-quality` no validaba `sourceFormat` en runtime.
- **Decisión técnica:** restringir el separador de repetición a espacios horizontales, tabulaciones y puntuación débil; validar explícitamente el formato de origen permitido por el snapshot.
- **Archivos modificados:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `ESTADO_Y_PROGRESO.md`, `README.md`, `docs/ANALISIS_TEXT_QUALITY.md`, `PLAN_DE_TRABAJO.md`.
- **Implementación realizada:** los saltos de línea ya no conectan tokens para la regla `repeated-word`; la entrada rechaza `sourceFormat` desconocidos, igual que `style-metrics`.
- **Pruebas añadidas:** dos pruebas de regresión: repetición separada por salto de línea y rechazo de formato inválido. Total del paquete: 23 pruebas definidas (15 text-quality y 8 style-metrics).
- **Comandos ejecutados:** ninguno; las modificaciones se hicieron mediante la API de contenido de GitHub y no hubo checkout ejecutable.
- **Resultados reales:** cambios publicados en `main`; typecheck, build y tests continúan sin ejecutar. No se declara validación superada.
- **Límites y riesgos:** el límite de párrafo se aproxima con saltos de línea y no sustituye los bloques estructurales de la ingesta. La regla de repetición sigue siendo una señal superficial y puede marcar énfasis intencional dentro de una línea.
- **Compatibilidad del contrato:** sin cambios en contrato común 1.0.0 ni en la forma de los resultados.
- **Commits de código y pruebas:** `db062465b8a33ba84467c156cdb3c00f937573ea`, `71e550afcad82ef1ed8cc1a6e368d3c179ea4d2e`. Documentación de estado/README/diseño/plan: commits posteriores en esta misma secuencia.


### 2026-11-29 — Quinta tanda: retención acotada de candidatos
- **Objetivo:** evitar que el límite de salida de hallazgos se aplicara solo después de acumular todos los candidatos en memoria.
- **Problema detectado:** collectCandidates almacenaba todos los tokens léxicos y todos los candidatos antes de truncar el resultado, lo que elevaba el consumo de memoria en manuscritos con muchas coincidencias.
- **Decisión técnica:** recorrer los tokens repetidos con un iterador secuencial; contar todos los candidatos, pero retener como máximo N candidatos por regla, donde N es maxFindings. Como cada regla recorre el texto en orden ascendente, la unión de los primeros N candidatos de cada regla contiene necesariamente los N primeros candidatos globales.
- **Archivos modificados:** src/text-quality.ts, tests/text-quality.test.mjs, ESTADO_Y_PROGRESO.md, docs/ANALISIS_TEXT_QUALITY.md, PLAN_DE_TRABAJO.md y README.md.
- **Implementación realizada:** el resultado conserva conteos exactos por regla y total de candidatos; el orden y el truncamiento global se aplican sobre una colección acotada a un máximo de cinco veces maxFindings.
- **Pruebas añadidas:** caso con 12.000 repeticiones de espacios y maxFindings igual a 1; comprueba que se devuelve un hallazgo, se contabilizan los 12.000 y se informan 11.999 omisiones.
- **Total definido:** 24 pruebas (16 text-quality, 8 style-metrics).
- **Comandos ejecutados:** ninguno. No hubo entorno checkout/Node en esta sesión.
- **Resultados reales:** cambios publicados en main; no se ejecutó typecheck, build ni test. No se afirma que compile ni que la prueba de estrés haya pasado.
- **Límites y riesgos:** el motor sigue recorriendo el texto completo para contar candidatos exactos; no se ha medido tiempo real ni se establece un límite de duración. La retención de tokens y candidatos está acotada, pero no se garantiza el comportamiento de memoria interno del runtime.
- **Compatibilidad del contrato:** sin cambios en el contrato común 1.0.0 ni en la forma pública del informe.
- **Commits:** implementación y streaming: aa6aafdf6f02e7d56aca45efb99d03ceb4c8040d y a3e0c00c0234d62b199c059b8aca2dae99ab9cac; prueba: bf4abf2306ccf3fb64f15affad717c1eda69ee71; documentación: commits de esta tanda posteriores en main.


### 2026-11-29 — Sexta tanda: concordancia nominal experimental en español y portugués
- **Objetivo:** iniciar el análisis gramatical contextual con una regla pequeña, explicable y de baja ambición, evitando presentar heurísticas como corrección gramatical completa.
- **Decisión técnica:** incorporar dos reglas independientes según el idioma declarado. En español busca los determinantes plurales los/las/unos/unas; en portugués os/as/uns/umas. Solo considera candidatos cuando la forma léxica siguiente termina en vocal, patrón que puede corresponder a un sustantivo singular. No infiere género ni sintaxis.
- **Evidencia:** el rango cubre literalmente determinante y forma siguiente, con offsets UTF-16 absolutos y estado candidate. Los conteos por regla incluyen estas nuevas reglas y la retención acotada se aplica también a ellas.
- **Archivos modificados:** src/text-quality.ts, tests/text-quality.test.mjs, docs/ANALISIS_TEXT_QUALITY.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y README.md.
- **Pruebas añadidas:** tres pruebas definidas: candidato en español, candidato en portugués y no marcar plurales concordantes ni activar las reglas para inglés.
- **Total definido:** 27 pruebas (19 text-quality y 8 style-metrics).
- **Comandos ejecutados:** ninguno. El trabajo se realizó mediante edición remota de GitHub; no hubo checkout ejecutable del paquete.
- **Resultados reales:** archivos publicados en main. No se afirma que typecheck, build o tests hayan pasado.
- **Límites y riesgos:** patrón morfológico superficial. Puede señalar nombres propios, títulos, elipsis o palabras que no funcionen como sustantivos. No cubre género, concordancia sujeto-verbo, adjetivos, pronombres, excepciones léxicas ni análisis sintáctico. La ausencia de hallazgos no acredita corrección gramatical. Inglés queda expresamente sin regla de concordancia en esta tanda.
- **Contrato:** no cambia el contrato común 1.0.0; se amplía la unión local TextQualityRuleId y los contadores de reglas.
- **Estado de validación:** typecheck, build, tests y mediciones de rendimiento continúan pendientes.


### 2026-11-29 — Séptima tanda: reducción de falsos positivos de concordancia
- **Objetivo:** corregir una debilidad conceptual descubierta al revisar la primera heurística nominal: una palabra terminada en vocal no es necesariamente un sustantivo singular.
- **Problema detectado:** la regla podía señalar secuencias como «los quiero» al confundir el verbo con un sustantivo singular.
- **Decisión técnica:** sustituir la inferencia basada en sufijos por dos vocabularios explícitos y limitados de sustantivos singulares frecuentes, uno para español y otro para portugués. La regla solo genera candidatos cuando el token siguiente pertenece a la lista del idioma declarado.
- **Implementación:** se conservan determinantes plurales, offsets UTF-16, evidencia literal, estado candidate, conteos y límite de candidatos. La lista está en el propio paquete y no requiere servicios externos.
- **Pruebas añadidas:** dos pruebas negativas para secuencias verbales en español/portugués y palabras fuera del vocabulario.
- **Total definido:** 29 pruebas (21 text-quality y 8 style-metrics).
- **Archivos modificados:** src/text-quality.ts, tests/text-quality.test.mjs, docs/ANALISIS_TEXT_QUALITY.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y README.md.
- **Comandos ejecutados:** ninguno. Los cambios se realizaron mediante la API remota de GitHub, sin checkout ejecutable del paquete.
- **Resultados reales:** cambios publicados en main. Typecheck, build y tests no están ejecutados ni acreditados.
- **Límites y riesgos:** el vocabulario parcial reduce cobertura y no detecta errores con sustantivos no listados. Aún puede señalar nombres propios, títulos, elipsis o usos especiales de palabras incluidas. No equivale a análisis morfosintáctico.
- **Contrato:** sin cambios en el contrato común 1.0.0 ni en las formas públicas del resultado.


### 2026-11-29 — Octava tanda: concordancia sujeto-verbo limitada
- **Objetivo:** incorporar una primera señal de discordancia sujeto-verbo sin fingir análisis sintáctico general.
- **Diseño:** comparar pronombres sujeto explícitos con formas finitas de presente reconocidas en inventarios cerrados por idioma. Solo se examinan pares adyacentes pronombre-verbo; cada token tiene una etiqueta de persona/número explícita.
- **Implementación:** reglas es-subject-verb-agreement y pt-subject-verb-agreement en text-quality. Los hallazgos son candidatos, con evidencia literal que abarca ambos tokens y offsets UTF-16.
- **Pruebas añadidas:** cinco casos positivos/negativos: discordancia y concordancia en español, discordancia y concordancia en portugués, y exclusión de una palabra intermedia/inglés.
- **Total de pruebas definidas:** 34 (26 text-quality y 8 style-metrics).
- **Archivos modificados:** src/text-quality.ts, tests/text-quality.test.mjs, docs/ANALISIS_TEXT_QUALITY.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y README.md.
- **Validación ejecutada:** ninguna. Se editaron archivos mediante API remota de GitHub; no hay checkout local ni dependencias instaladas.
- **No verificado:** compilación TypeScript, build ESM, ejecución de las 34 pruebas, rendimiento, calidad lingüística con corpus regionales.
- **Límites:** solo pronombres explícitos contiguos y formas presentes incluidas. No detecta sujeto tácito/nominal/compuesto, inversión, perífrasis, tiempos fuera de inventario, palabras intermedias ni concordancia a distancia. El inventario no es norma completa de español o portugués y debe validarse dialectalmente.
- **Contrato:** no se modificó el contrato común 1.0.0; las reglas se expresan como nuevos valores de ruleId dentro de la operación text-quality existente.


### 2026-11-29 — Corrección de límites Unicode en sujeto-verbo
- **Hallazgo de revisión:** el límite `\\b` de JavaScript es ASCII-céntrico y puede fallar alrededor de letras acentuadas; afectaba pronombres como «Él»/«Você» y formas como «são».
- **Corrección:** se sustituyó por lookbehind/lookahead con propiedades Unicode de letras, marcas, números y guion bajo.
- **Regresión añadida:** dos pruebas para discordancia portuguesa con pronombres/formas acentuadas y para no fragmentar «Él es».
- **Total actualizado:** 36 pruebas definidas (28 text-quality y 8 style-metrics); no ejecutadas.
- **Validación:** no se ejecutó typecheck/build/tests; corrección estática remota.


### 2026-11-29 — Exclusión de pronombres ambiguos en sujeto-verbo
- **Revisión:** se identificaron riesgos de falso positivo por tratar «nos» portugués como sujeto, y por asignar un único paradigma a «tu» portugués y «vos» español pese a la variación regional.
- **Cambio:** se retiraron esas formas del mapa de pronombres admitidos; la regla se limita a formas cuyo mapeo de persona/número está representado en el inventario actual.
- **Regresión:** se añadieron dos pruebas para «Nos vemos amanhã», «Vos comes temprano» y «Tu fala comigo» (casos excluidos del diagnóstico automático).
- **Total:** 38 pruebas definidas (30 text-quality y 8 style-metrics), no ejecutadas.
- **Validación:** no se ejecutó compilación ni tests.


### 2026-11-29 — Novena tanda: corregir exclusión de `tu` portugués y explicaciones nominales
- **Revisión del código frente a las decisiones documentadas:** el mapa `SUBJECT_PERSON.pt` aún incluía `tu: "2s"`, a pesar de que la tanda anterior lo había excluido por variación dialectal no cubierta. Con «Tu fala comigo», la regla podía generar una discordancia artificial entre el pronombre y la forma de tercera persona.
- **Corrección implementada:** retirado `tu` del mapa portugués. La expresión regular se construye desde ese mapa, por lo que `tu` deja de ser candidato de análisis. La prueba de regresión existente «does not impose a single regional conjugation on excluded pronoun variants» ya contiene el caso «Tu fala comigo» y ahora expresa el comportamiento esperado.
- **Corrección de explicación:** las explicaciones en español y portugués de concordancia nominal ya no dicen que la palabra termina en vocal. Ahora describen el criterio real del vocabulario explícito y limitado de sustantivos frecuentes.
- **Archivos modificados:** `src/text-quality.ts`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `BITACORA_DE_DESARROLLO.md`.
- **Pruebas:** no se añadieron casos nuevos porque la regresión pertinente ya existía. Total: 38 pruebas definidas (30 `text-quality`, 8 `style-metrics`). No se ejecutaron.
- **Investigación de CI:** se confirmó que existe `.github/workflows/motor-literario-typescript.yml`, pero sus filtros solo cubren `base de datos/Motor-Literario/**`, el propio workflow y `docs/ANALISIS-LITERARIO-ESTADO.md`; no incluye `3/**`. Una ejecución reciente del workflow falló en el type-check del anfitrión por TS7006 en `base de datos/Motor-Literario/typescript/src/narrative-pronoun-syntactic-context.ts(167,25)` (`candidate` implícitamente `any`). Es una incidencia externa a `3/`, no se modifica por la restricción de carpeta.
- **Estado de validación:** no se ejecutaron typecheck/build/tests del paquete `3/`. El estado combinado consultado para el HEAD anterior no reportó statuses, lo que no equivale a una validación. No se declara compilación ni pruebas satisfactorias.
- **Próximo paso:** conseguir ejecución aislada del paquete `3/` en Node con las dependencias declaradas; después corregir cualquier fallo real antes de añadir nuevas reglas.


### 2026-11-29 — Décima tanda: corregir límites Unicode de concordancia nominal
- **Objetivo:** evitar omisiones de tokens con letras acentuadas en las reglas de concordancia nominal.
- **Problema detectado:** `\\b` en expresiones regulares JavaScript no reconoce de forma general las letras Unicode acentuadas como caracteres de palabra. Un vocabulario podía incluir `árbol`/`árvore` y, aun así, la regex no detectar esos tokens en la posición correspondiente.
- **Decisión técnica:** usar límites explícitos mediante lookbehind/lookahead negativo con `\\p{L}`, `\\p{M}`, `\\p{N}` y guion bajo. Se mantiene la lista de determinantes y vocabulario; solo cambia la definición de frontera del token.
- **Archivos modificados:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`.
- **Prueba añadida:** un caso combinado para sustantivos acentuados españoles y portugueses; verifica conteos y evidencia literal. Batería definida: 39 pruebas (31 text-quality, 8 style-metrics).
- **Comandos ejecutados:** ninguno. La edición se realizó por GitHub; no hay checkout local ejecutable ni dependencias instaladas en este entorno.
- **Resultados reales:** cambio y prueba publicados en `main`; no se afirma que compile ni que los tests pasen.
- **Riesgos/límites:** el cambio solo corrige límites de token Unicode; no amplía el vocabulario ni acredita precisión lingüística. Los ejemplos de regresión prueban el reconocimiento léxico, no la gramática completa.
- **Contrato:** sin cambios en contrato común 1.0.0 ni en la API pública.


### 2026-11-29 — Undécima tanda: equivalencia Unicode canónica en vocabulario nominal
- **Objetivo:** evitar falsos negativos cuando el texto contiene acentos codificados como letra base más marca combinante en vez de carácter precompuesto.
- **Problema detectado:** los vocabularios están escritos en NFC. La expresión regular captura marcas combinantes, pero una búsqueda directa de la secuencia descompuesta no coincide con la clave precompuesta.
- **Decisión técnica:** normalizar a NFC exclusivamente el token temporal utilizado para consultar `SINGULAR_NOUNS`; aplicar luego `toLocaleLowerCase(language)`. Nunca normalizar el snapshot, la evidencia ni los offsets.
- **Archivos modificados:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`.
- **Prueba añadida:** una prueba conjunta en español y portugués con `a` + U+0301, que valida el candidato, el fragmento literal descompuesto y la igualdad con `text.slice(start, end)`.
- **Comprobación ejecutada:** script aislado con Node 22 sobre la expresión regular, NFC y fronteras Unicode. Resultado: reconocimiento correcto, clave `árbol`, extracto original preservado y cero coincidencias al incrustar el determinante en `xlos`. No es ejecución de la suite del paquete.
- **Batería:** 40 pruebas definidas (32 text-quality, 8 style-metrics); suite completa, typecheck y build sin ejecutar.
- **Riesgos/límites:** la normalización solo afecta a la clave de consulta. No se amplían vocabularios ni se afirma corrección lingüística completa.
- **Contrato:** sin cambios; offsets UTF-16 y evidencia exacta permanecen compatibles con 1.0.0.


### 2026-11-29 — Duodécima tanda: equivalencia Unicode en concordancia sujeto-verbo
- **Objetivo:** eliminar falsos negativos por codificación Unicode canónicamente equivalente en pronombres y verbos acentuados.
- **Problema:** límites `\\p{L}`/`\\p{M}` reconocían los tokens descompuestos, pero la consulta directa de los mapas NFC no coincidía con la secuencia descompuesta.
- **Decisión:** capturar pares de tokens Unicode; normalizar cada token a NFC solo para la consulta léxica, sin normalizar la cadena original ni modificar offsets/evidencia. La regla mantiene inventarios cerrados y exige desajuste de persona/número.
- **Archivos modificados:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`, `PLAN_DE_TRABAJO.md`.
- **Prueba añadida:** forma portuguesa descompuesta `Você são`; exige hallazgo y extracto exacto coincidente con el slice UTF-16 original.
- **Comprobación ejecutada:** script aislado Node 22 de regex, normalización e inventarios de prueba; obtuvo `você`/`são`, desajuste 3s/3p y evidencia literal intacta. No es la suite del paquete.
- **Batería definida:** 41 pruebas (33 text-quality, 8 style-metrics). No se ejecutaron typecheck, build ni tests del paquete.
- **Límites:** solo se mejora equivalencia Unicode de claves conocidas; la regla no se convierte en parser sintáctico ni conjugador general.
- **Contrato:** sin cambios, compatible con contrato común 1.0.0.


### 2026-11-29 — Decimotercera tanda: límites de línea y reparación de regex sujeto-verbo
- **Objetivo:** auditar falsos positivos por saltos de línea y verificar que la regex sujeto-verbo realmente utiliza clases Unicode.
- **Hallazgo crítico:** las barras inversas de la regex sujeto-verbo habían quedado duplicadas dentro del literal regex (`\\\\p`/`\\\\s` en la representación de archivo). El patrón no aplicaba las clases Unicode previstas. Se corrigió para usar escapes regex simples.
- **Hallazgo de precisión:** `\\s+` permitía que los analizadores nominal y sujeto-verbo enlazaran palabras separadas por saltos de línea, incluidos límites de verso/párrafo. Se reemplazó por un patrón de espacios horizontales que excluye CR, LF, U+2028, U+2029, VT y FF, manteniendo tabs horizontales.
- **Cambios:** `src/text-quality.ts`; prueba de regresión en `tests/text-quality.test.mjs`; actualización de análisis técnico, estado y plan.
- **Prueba nueva:** rechaza `Yo\ncomen`, `Você\r\nsão`, `Los\nlibro` y separación U+2028 en portugués; acepta `Yo\tcomen` como tokens adyacentes separados horizontalmente.
- **Validación:** script aislado Node 22 de regex y límites de línea; no se ejecutaron tests del paquete, typecheck ni build.
- **Total definido:** 42 pruebas (34 text-quality y 8 style-metrics).
- **Límite:** esta reparación no convierte las heurísticas en análisis sintáctico. La relación sujeto-verbo solo se considera entre tokens adyacentes en el mismo segmento de línea y si ambos aparecen en los inventarios cerrados.


### 2026-11-29 — Decimocuarta tanda: regresiones de ambigüedad sujeto-verbo
- **Objetivo:** evitar falsos positivos al confundir nombres propios/sujetos nominales con pronombres explícitos y al ignorar puntuación interpuesta.
- **Prueba nueva:** se añadieron cuatro entradas negativas: `María comen temprano`, `Maria falam cedo`, `Yo, comen temprano` y `Yo—comen temprano`.
- **Resultado esperado por diseño:** solo se genera candidato si el primer token es un pronombre explícito incluido en el mapa lingüístico y el segundo una forma finita inventariada, con separación horizontal directa. La puntuación no se trata como espacio.
- **Comprobación ejecutada:** script aislado Node 22 de patrones de tokenización/límites; no se ejecutó la función compilada ni la suite completa.
- **Batería definida:** 43 pruebas (35 text-quality y 8 style-metrics).
- **Documentación:** análisis técnico, estado y plan actualizados.
- **Contrato:** sin cambios.


### 2026-11-29 — Decimoquinta tanda: abstención ante homógrafos nominales/verbales
- **Objetivo:** reducir falsos positivos en concordancia nominal cuando el token posterior al determinante plural también puede ser un verbo.
- **Hallazgo:** `casa` figura como sustantivo singular en ambos vocabularios, pero también es forma verbal de tercera persona. En `Las casa el juez` / `As casa o padre`, el primer token puede ser pronombre clítico y `casa` el verbo; la heurística artículo+sustantivo no puede resolverlo sin sintaxis.
- **Implementación:** conjunto explícito `AMBIGUOUS_NOUN_VERB_FORMS` para español y portugués, con `casa`; la regla se abstiene para ese token. No se modifica el texto ni la evidencia.
- **Prueba añadida:** regresión bilingüe para exigir cero hallazgos nominales en ambas secuencias ambiguas.
- **Trade-off documentado:** posible falso negativo cuando `casa` sea realmente un sustantivo singular mal concordado. Se prefiere abstención a acusación no sustentada. El inventario no se presenta como exhaustivo.
- **Batería definida:** 44 pruebas (36 text-quality, 8 style-metrics).
- **Validación:** no ejecutada la suite, typecheck ni build del paquete; la comprobación de fuente no equivale a ejecución funcional.
- **Contrato:** sin cambios.


### 2026-11-29 — Decimosexta tanda: homógrafos camino/caminho
- **Objetivo:** ampliar la auditoría de palabras que son sustantivos singulares y también formas verbales finitas.
- **Hallazgos:** `camino` en español (sustantivo / primera persona singular de `caminar`) y `caminho` en portugués (sustantivo / primera persona singular de `caminhar`).
- **Riesgo detectado:** el patrón artículo plural + token podía confundir el clítico de objeto `los/os` con un artículo, en secuencias como `Cuando los camino...` y `Quando os caminho...`.
- **Implementación:** añadir `camino` y `caminho` a `AMBIGUOUS_NOUN_VERB_FORMS`; no se modifica el texto fuente ni la evidencia. Abstención conservadora, con coste potencial de falsos negativos nominales documentado.
- **Prueba:** regresión bilingüe para exigir cero hallazgos nominales.
- **Total definido:** 45 pruebas (37 text-quality y 8 style-metrics).
- **Validación:** no se ejecutaron suite, typecheck ni build del paquete.
- **Contrato:** sin cambios.


## 2026-11-29 — Adopción del objetivo de 30 idiomas, escritura y traducción literaria
- **Objetivo:** ampliar la meta del área para incluir asistencia de escritura en 30 idiomas y traducción integral entre los 870 pares direccionales.
- **Decisión:** 3 coordina análisis, sugerencias de escritura y QA/traducción como artefacto separado; consume estructura de 1 y contexto narrativo de 2. Nunca altera el original.
- **Documentación:** se añadió docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md y se actualizaron instrucciones, plan y estado.
- **Implementación funcional:** esta tanda establece alcance y arquitectura objetivo; no añade todavía motor de traducción ni nuevas capacidades lingüísticas.
- **Pruebas:** no se añadieron ni ejecutaron pruebas de código en esta tanda documental.
- **Contrato:** se mantiene 1.0.0; se requiere propuesta coordinada de campos sourceLanguage/targetLanguage, variante, segmentos alineados y procedencia del motor.
- **Límite:** el código actual es experimental y parcial; la traducción literaria completa y la asistencia en 30 idiomas siguen pendientes.


## 2026-11-29 — Reorganización del desarrollo integral
- Se asigna a 3 análisis literario, continuidad/calidad, asistencia de escritura, workflows de traducción, motor generativo y QA final.
- Se formalizan solicitudes explícitas, DAG, caché versionada, presupuestos, artefactos derivados y puertas G0–G6; meta de 30 idiomas/870 pares.
- Contrato común 1.0.0 no cambia; propuesta multilingüe pendiente de acuerdo. Sin imports entre carpetas.
- Cambio documental; no implementa todavía motor generativo, orquestador ni cobertura lingüística completa. No se ejecutan pruebas de código.


### 2026-11-29 — Reanudación: auditoría de instrucciones y selección de prioridad
- **Objetivo:** continuar el desarrollo siguiendo las instrucciones vigentes de `3/` y el inventario maestro compartido.
- **Documentos leídos:** `INSTRUCCIONES_IA.md`, `CONTRATO_INTEGRACION.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md`, `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`, `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` y `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`.
- **Inspección de código:** entrada pública `src/index.ts`; paquete `package.json`; analizadores `src/text-quality.ts` y `src/style-metrics.ts`; documentación técnica de ambas capacidades.
- **Estado observado:** paquete 0.2.0; dos capacidades anunciadas; 45 pruebas descritas como definidas, no ejecutadas. Typecheck/build/tests no acreditados.
- **Decisión técnica:** no ampliar heurísticas antes de estabilizar. Añadir más reglas sin ejecutar la suite aumentaría el riesgo de regresiones y falsos positivos.
- **Archivos modificados en esta tanda:** `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md` (solo dentro de `3/`).
- **Pruebas:** ninguna ejecutada en esta sesión. El acceso remoto al repositorio no ofrece checkout ejecutable ni runner Node/npm para este paquete; no se atribuye éxito a ninguna validación.
- **Pendiente inmediato:** ejecutar `npm install`, `npm run typecheck`, `npm run build` y `npm test` sobre el mismo snapshot; corregir fallos observados y registrar salidas exactas. No marcar G4 hasta entonces.
- **Cobertura:** no cambia. 30 idiomas/870 pares permanecen como objetivo pendiente de validación independiente.
- **Contrato:** sin cambios; sigue 1.0.0.


### 2026-11-29 — Inventario ampliado de analizadores anfitriones
- **Objetivo:** ampliar la auditoría de capacidades existentes para decidir qué debe consumir Carpeta 3 y qué pertenece a las otras áreas.
- **Problema detectado:** la auditoría inicial cubría siete módulos principales, pero el árbol anfitrión contiene muchos más descubridores especializados y suites de regresión; sin un mapa de propiedad se corre el riesgo de duplicar extracción narrativa.
- **Decisión técnica:** documentar inventario por dominio y separar existencia de archivos, comportamiento leído y cobertura realmente demostrada. No copiar ni modificar implementaciones anfitrionas.
- **Archivos creados/modificados (solo 3/):** `docs/INVENTARIO_ANALIZADORES_ANFITRION.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `BITACORA_DE_DESARROLLO.md`.
- **Implementación realizada:** catálogo de módulos de proofreading, análisis descriptivo, consistencia, hilos abiertos, continuidad, transiciones, estructura, extracción de eventos, observaciones, referencias temporales, personajes/estados/conocimiento, relaciones, objetos, preguntas, información, ideas y pronombres. Se documentó el límite entre Carpeta 1 (ingesta), Carpeta 2 (extracción/canon) y Carpeta 3 (evaluación editorial).
- **Pruebas añadidas:** ninguna; esta tanda es auditoría documental y no cambia código runtime.
- **Comandos ejecutados:** ninguno. La conexión de repositorio permite leer/escribir GitHub, pero no ejecutar Node/npm sobre un checkout de este repositorio.
- **Resultados reales:** árbol de GitHub consultado; siete módulos fuente anfitriones leídos directamente; pruebas representativas de consistencia, hilos abiertos y análisis literario inspeccionadas parcialmente. No se ejecutó ninguna suite.
- **Límites, riesgos y tareas pendientes:** inventario de rutas no equivale a auditoría línea por línea. Debe continuar la inspección de pruebas y módulos restantes. La validación real de `3/` sigue siendo prioridad y bloquea cualquier declaración de estabilidad.
- **Compatibilidad del contrato:** sin cambios; contrato común 1.0.0.
- **Commit:** inventario publicado en `ebc9ff9c755a93003d77ebf79c2fef8cdd1f8877`; actualizaciones de estado/plan/bitácora registradas en commits sucesivos de `main`.


### 2026-11-29 — Taxonomía versionada de hallazgos editoriales
- **Objetivo:** definir un modelo común para informes de Carpeta 3 que permita clasificar problemas sin confundir gravedad, confianza, evidencia y decisión editorial.
- **Diseño:** dimensiones independientes de dominio, categoría, gravedad, alcance, estado de evidencia (contrato común) y estado de revisión humana. Se añadieron categorías para lingüística, estilo, estructura, continuidad, trama, omisiones, escritura y traducción.
- **Implementación:** src/finding-taxonomy.ts exporta vocabularios versionados y createEditorialFinding. El constructor valida identidad y metadatos, evidencia no vacía, proyecto/documento/revisión coincidentes, rangos UTF-16 dentro del snapshot y excerpt idéntico a la porción literal. Copia y congela la salida.
- **Protección del original:** la recomendación permanece como dato opcional separado; no hay aplicación de cambios ni mutación del snapshot.
- **Pruebas añadidas:** 11 casos para taxonomía, sobre compatible, estado humano separado, inmutabilidad, aislamiento, offsets inválidos, extractos incorrectos, vocabularios/confianza, datos incompletos, evidencias múltiples y no aplicación de recomendaciones.
- **Archivos creados:** src/finding-taxonomy.ts, tests/finding-taxonomy.test.mjs y docs/TAXONOMIA_HALLAZGOS.md. **Archivo actualizado:** src/index.ts.
- **Validación ejecutada:** ninguna. Se publicaron cambios por API remota; no se ejecutaron npm install, npm run typecheck, npm run build ni npm test sobre este snapshot. No se declara que compile ni que pasen las 55 pruebas.
- **CI inspeccionado:** el workflow existente no incluye 3/**; ejecuta en el directorio anfitrión y falló en Type-check antes de build/tests. No usar ese resultado como señal de éxito o fallo del paquete 3.
- **Contrato:** permanece 1.0.0; la taxonomía extiende el payload genérico local sin cambiar el contrato compartido.
- **Estado resultante:** implementación añadida, pendiente de validación G4. Próximo paso prioritario: obtener ejecución Node 22.13+ para instalar, typecheck, build y suite completa del paquete 3; corregir cualquier fallo demostrado.


### 2026-11-29 — Recuento corregido y revisión de documentación
- Recuento directo de declaraciones test(): text-quality 37, style-metrics 8 y finding-taxonomy 11; total 56 definidas.
- Se corrige el registro anterior que decía 10 pruebas nuevas y 55 totales. No se ejecutó la suite.
- Se detectó que el plan operativo aún listaba la taxonomía como pendiente aunque ya existe implementación. Se sincroniza su estado a IMPLEMENTADA_SIN_VALIDAR.
- La disponibilidad de Node en el entorno de trabajo no equivale a disponer del checkout exacto del repositorio ni de TypeScript 5.9.3; no se atribuyen resultados de validación a este paquete.


### 2026-11-29 — Rechazo de confianza no calibrada
- **Problema:** el constructor permitía transportar una puntuación confidence arbitraria de 0..1, incompatible con la nota del contrato común que exige calibración y documentación.
- **Cambio:** confidence se retiró del input tipado y del sobre de salida. En runtime, la presencia de esa propiedad se rechaza hasta definir un protocolo de calibración reproducible.
- **Pruebas:** se ajustó el caso de validación de taxonomía para comprobar que un confidence no calibrado es rechazado; la suite conserva 11 casos de taxonomía y 56 pruebas definidas en total.
- **Documentación:** TAXONOMIA_HALLAZGOS.md y ESTADO_Y_PROGRESO.md actualizados.
- **Validación ejecutada:** ninguna; el checkout ejecutable y las dependencias de este snapshot no están disponibles en la sesión. No se declara compilación ni suite aprobada.
- **Alcance:** solo archivos bajo 3/; contrato común 1.0.0 sin cambios.


### 2026-11-29 — Intento de validación local y corrección semántica
- **Intento de checkout:** `git clone --depth 1 --branch main https://github.com/jmpixelapp-jpg/desarrollo.git /tmp/desarrollo-check` falló porque el entorno no pudo resolver `github.com`. El checkout exacto de main no quedó disponible.
- **Entorno detectado:** Node v22.16.0, npm 10.9.0, TypeScript global 5.8.3. El proyecto declara TypeScript ^5.9.3; no se sustituyó la dependencia del proyecto por el compilador global.
- **Corrección de código:** eliminado el transporte de confidence no calibrado en finding-taxonomy. La propiedad se rechaza en runtime, conforme al contrato común.
- **Prueba:** se actualizó el caso de validación de valores para comprobar el rechazo de confidence no calibrado; la cantidad de pruebas no cambia.
- **Archivos del commit:** src/finding-taxonomy.ts, tests/finding-taxonomy.test.mjs, docs/TAXONOMIA_HALLAZGOS.md, ESTADO_Y_PROGRESO.md y BITACORA_DE_DESARROLLO.md. Solo rutas bajo 3/.
- **Commit:** `fabe4945d5d4a99c4a514c3940478abf4832a850`.
- **Validación:** no se ejecutaron npm install, typecheck, build ni npm test por falta de acceso DNS/checkout. Se verificó por relectura remota que los cinco archivos contienen los cambios.


### 2026-11-29 — Corrección del ancla de espacio tras puntuación y comillas
- **Problema:** la regla `missing-space-after-punctuation` detectaba coma/punto y coma/dos puntos seguidos de comilla de cierre como si el siguiente carácter fuera texto, y proponía insertar el espacio antes de cerrar las comillas.
- **Cambio:** ahora reconoce una secuencia de signos de cierre admitidos; la evidencia cubre puntuación + cierres y la inserción se ancla después de ellos. Si después del cierre ya hay espacio o fin de texto, no se emite candidato. Se preserva el caso simple sin cierres.
- **Regresión añadida:** `Ella dijo "Hola,"respondió Ana.` debe producir evidencia literal `,"` e inserción UTF-16 17; también se cubre `Ella dijo: «Hola,»respondió Ana.`, con evidencia `,»` e inserción 18. Ambos anclajes quedan justo antes de `respondió`.
- **Comprobación aislada:** Node 22.16.0 confirmó el match, el excerpt `,"`, el offset 17 y el sufijo esperado. No se ejecutó la función compilada ni la suite completa.
- **Recuento:** 38 pruebas text-quality + 8 style-metrics + 11 taxonomía = 57 pruebas definidas, no ejecutadas.
- **Archivos modificados:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `BITACORA_DE_DESARROLLO.md`. Solo dentro de `3/`.
- **Commits de implementación/documentación técnica:** `47a88a885652fc4a371e5a442308d1b3570476be`, `e23dae88388bf2fce9ab94a2b0159c279429c5ee`, `e738071ff057d5b161637379f960454688dcf1d6`, `1c74947b55130b4579eb1f988d5c72523ee3715f`, `d936ad49414a0a1e25e9c758c3d7b488e41e5ea1`, `40165839fed819b774d6895e6acd9251ef26f2a2`.
- **Validación:** la regex/offset se probó aisladamente; npm install, typecheck, build y suite de paquete siguen pendientes por falta de checkout/dependencias en el entorno.


### 2026-11-29 — Aislamiento de IDs de hallazgos por proyecto
- **Problema:** el ID determinista de `text-quality` no incluía `projectId`. Dos proyectos con el mismo `documentId`, revisión, regla y rango podían producir la misma identidad de hallazgo.
- **Cambio:** se incorporó `projectId` al ID, preservando la determinación para el mismo proyecto/documento/revisión/regla/rango.
- **Regresión:** mismo texto, documentId, revisión y hallazgo en project-a y project-b; los IDs deben diferir y cada evidencia debe conservar el projectId correcto.
- **Recuento:** 39 text-quality + 8 style-metrics + 11 taxonomía = 58 pruebas definidas. No ejecutadas como suite.
- **Archivos:** `src/text-quality.ts`, `tests/text-quality.test.mjs`, `docs/ANALISIS_TEXT_QUALITY.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `BITACORA_DE_DESARROLLO.md`.
- **Validación:** revisión de consistencia por lectura remota; typecheck, build y suite siguen pendientes.


### 2026-11-29 — Comillas ASCII de apertura después de dos puntos
- **Problema:** la comilla ASCII es ambigua; en `Dijo:"Hola"respondió` el algoritmo anterior la trataba como cierre y proponía insertar después de toda la cita.
- **Cambio:** cuando el signo es dos puntos y el siguiente carácter es comilla ASCII simple o doble, se interpreta como apertura y la inserción se ancla inmediatamente después de los dos puntos, antes de la comilla.
- **Prueba:** verifica evidencia literal, offset UTF-16 10 y conservación del sufijo.
- **Límite:** heurística local; no clasifica universalmente comillas ASCII en cualquier contexto.
- **Recuento:** 40 text-quality + 8 style-metrics + 11 taxonomía = 59 pruebas definidas; ejecución integral pendiente.


### 2026-11-29 — Abreviaturas compuestas en detector de inicio de oración
- **Problema:** el punto final de abreviaturas compuestas podía confundirse con cierre de oración y disparar un falso positivo sobre la palabra siguiente.
- **Cambio:** se amplió el filtro de abreviaturas frecuentes para contemplar `EE. UU.`, `U.S.`, `U.K.`, `e.g.`, `i.e.`, `a.m.` y `p.m.`, manteniendo las abreviaturas simples existentes.
- **Pruebas:** abstención tras abreviaturas en español e inglés; detección tras un punto terminal real.
- **Límite:** inventario heurístico compartido, no exhaustivo ni adaptado a todas las convenciones editoriales.
- **Recuento:** 42 text-quality + 8 style-metrics + 11 taxonomía = 61 pruebas definidas. Suite completa pendiente.


### 2026-11-29 — Abstención conservadora tras puntos suspensivos
- **Problema:** el detector podía tratar puntos suspensivos como cierre definitivo y marcar minúscula en continuaciones como «No sé… quizá mañana».
- **Cambio:** el patrón de inicio de oración deja de aceptar el carácter de elipsis Unicode y evita reconocer el último punto de una secuencia ASCII `...` como frontera fiable. Se mantiene la detección tras `.`, `?` y `!` simples.
- **Prueba:** una regresión cubre ambas formas de puntos suspensivos.
- **Verificación:** se corrigió el escape del patrón regex en TypeScript y se releyó el archivo publicado.
- **Recuento:** 43 text-quality + 8 style-metrics + 11 taxonomía = 62 pruebas definidas. No se ha ejecutado la suite completa.


### 2026-11-29 — Acotaciones de diálogo después de una cita
- **Problema:** una cita cerrada seguida de una acotación como `«No voy.» dijo Ana.` puede confundirse con un nuevo inicio de oración.
- **Cambio:** se incorporó abstención solo si coinciden puntuación terminal, signo de cierre de cita y verbo de habla conocido en el idioma declarado. En inglés se reconocen construcciones con pronombre como `she said` y `he asked`.
- **Pruebas:** acotaciones en español, portugués e inglés; control positivo de una nueva oración que no es atribución.
- **Límite:** lista pequeña de verbos y pronombres, no parser de diálogo ni resolución de hablantes. Las rayas de diálogo se conservan sin regla especial porque el patrón actual no las interpreta como inicios de oración.
- **Recuento:** 45 text-quality + 8 style-metrics + 11 taxonomía = 64 pruebas definidas. Suite completa pendiente.


### 2026-11-29 — Iniciales personales antes de apellidos
- **Problema:** el punto de una inicial personal podía confundirse con cierre de oración y generar un falso aviso sobre la letra inicial minúscula del apellido.
- **Cambio:** se amplió la ventana de contexto previo a 32 unidades y se añadió abstención ante una secuencia de iniciales mayúsculas con punto y espacio.
- **Pruebas:** inicial simple, dos iniciales, tres iniciales y control positivo de oración ordinaria tras punto.
- **Límite:** la heurística no identifica personas ni valida la ortografía de apellidos. Puede abstenerse en un fragmento como `A. luego...`; esta pérdida potencial de detección se prefiere a afirmar un límite sin contexto suficiente.
- **Verificación:** se corrigió y releyó el patrón Unicode de iniciales.
- **Recuento:** 47 text-quality + 8 style-metrics + 11 taxonomía = 66 pruebas definidas. Suite completa pendiente.


### 2026-11-29 — Tratamientos personales y abreviaturas profesionales
- **Problema:** el punto de títulos como `Sr.`, `Prof.` o `Mr.` podía confundirse con el final de una oración.
- **Cambio:** se amplió el filtro compartido para títulos y abreviaturas profesionales comunes en español, portugués e inglés.
- **Pruebas:** ejemplos de tratamientos y profesiones agrupados por los tres idiomas.
- **Verificación aislada:** el matcher reconoce `Sr.`, `Prof.`, `D.`, `Dña.`, `Eng.`, `Mr.`, `Mrs.`, `Dr.` y abreviaturas ya existentes; no incluye `No.` en la lista de títulos.
- **Límite:** lista heurística, no exhaustiva ni adaptada a todas las regiones, normas editoriales o sentidos polisémicos.
- **Recuento:** 48 text-quality + 8 style-metrics + 11 taxonomía = 67 pruebas definidas. Suite completa pendiente.


### 2026-11-29 — Exclusión de esquemas URI y rutas Windows
- **Problema:** la regla de espacio tras puntuación podía interpretar los dos puntos de `https://`, `ftp://` y `C:\\` como puntuación de prosa.
- **Cambio:** se añadieron abstenciones para esquemas URI seguidos de `//` y para letras de unidad de rutas Windows seguidas de barra o barra inversa.
- **Prueba:** caso combinado con dos URL y una ruta local.
- **Verificación aislada:** los patrones clasificaron las dos URL y la ruta como sintaxis técnica, no como hallazgos de espacio.
- **Recuento:** 49 text-quality + 8 style-metrics + 11 taxonomía = 68 pruebas definidas. Suite completa pendiente.


### 2026-11-29 — Orientación de comillas y cierres anidados
- **Problema:** la regla podía tratar una comilla ASCII de apertura como cierre, y no consumía correctamente cierres anidados cuando la comilla aparecía antes del paréntesis.
- **Cambio:** ahora diferencia los cierres tipográficos (`”`, `»`, `’`), calcula el papel de comillas ASCII dobles/simples con el contexto previo y recorre la secuencia completa de cierres.
- **Pruebas añadidas:** espacio antes de comilla de apertura tipográfica y ASCII; inserción después de comilla ASCII y paréntesis de cierre anidados.
- **Verificación aislada:** cuatro comprobaciones del algoritmo de límites de comillas superadas. La suite completa no se ejecutó.
- **Recuento:** 51 text-quality + 8 style-metrics + 11 taxonomía = 70 pruebas definidas.


### 2026-11-29 — Signos consecutivos y puntos suspensivos
- **Problema:** el patrón de inicio de oración reconocía un solo signo terminal y no detectaba `?!`, `!!!` u otras secuencias expresivas.
- **Cambio:** acepta secuencias consecutivas de `?` y `!` como cierre, pero conserva la exclusión de puntos suspensivos ASCII y Unicode.
- **Prueba añadida:** dos ejemplos de puntuación expresiva y un control donde la elipsis no debe iniciar una alerta.
- **Verificación aislada:** el patrón detecta `?!`, `!!!` y el punto terminal simple; se abstiene ante `...` y `…`.
- **Recuento:** 52 text-quality + 8 style-metrics + 11 taxonomía = 71 pruebas definidas. Suite completa pendiente.


### 2026-11-29 — Rayas de diálogo e incisos
- Se amplió el patrón de comienzo de oración para admitir una raya larga después de puntuación terminal.
- Se añadió una abstención contextual para verbos de habla después de esa raya.
- **Hallazgo adicional:** el límite `\b` de JavaScript no reconoce de forma fiable los límites de palabra tras letras acentuadas. Se sustituyó por un límite explícito basado en propiedades Unicode en las listas de verbos de atribución en español, portugués e inglés.
- Pruebas cubren `—preguntó`, `—respondeu`, una nueva oración tras raya, continuación de oración e inciso.
- Verificación aislada de seis escenarios completada; no equivale a ejecutar la suite del paquete.
- Total definido: 72 pruebas.


### 2026-11-29 — Interrupciones de diálogo y guion corto
- Se añadieron tres casos negativos: acotación sin cierre terminal (`—No puedo—dijo Ana.`), continuación tras elipsis en diálogo y palabra compuesta con guion corto.
- Objetivo: no convertir interrupciones, continuaciones ni guiones léxicos en falsos inicios de oración.
- La regla sigue exigiendo puntuación terminal antes de una raya larga.
- Total definido: 54 text-quality + 8 style-metrics + 11 taxonomía = 73 pruebas. Suite completa pendiente.


### 2026-11-29 — Cierres tipográficos anidados
- Se añadió una prueba para una cita interior con comillas curvas, cita exterior con comillas angulares y paréntesis de cierre.
- Se comprueba que el espacio sugerido quede después de todos los delimitadores, no dentro de la cita ni entre cierres.
- Se corrigió el offset esperado tras calcularlo sobre el texto original (31 unidades UTF-16).
- Total definido: 55 text-quality + 8 style-metrics + 11 taxonomía = 74 pruebas. Suite completa pendiente.


### 2026-11-29 — Puntuación interior seguida de puntuación exterior
- Se identificó un falso positivo posible: la coma interior de una cita podía provocar una inserción antes del punto exterior que cierra el inciso/oración.
- Se añadió abstención cuando, después de los cierres, ya hay otro signo de puntuación.
- Se añadieron dos regresiones: secuencia correcta con punto exterior (sin hallazgo) y punto y coma exterior sin espacio (un único hallazgo anclado al punto y coma).
- Total definido: 57 text-quality + 8 style-metrics + 11 taxonomía = 76 pruebas. Suite completa pendiente.


### 2026-11-29 — Atribuciones tras cierres anidados
- La condición que identifica una cita terminal seguida por posible acotación admitía un único cierre. Se amplió a una secuencia de cierres.
- Se añadieron casos en español (`«No.») dijo Ana.`), portugués (`“Não.”» respondeu Ana.`) e inglés (`"I will not.") she said.`).
- Total definido: 58 text-quality + 8 style-metrics + 11 taxonomía = 77 pruebas. Suite completa pendiente.


### 2026-11-29 — Turnos alternos y atribuciones
- Se añadieron verbos frecuentes de orden, advertencia, intervención y continuación a las listas explícitas de español, portugués e inglés.
- Se añadió una prueba con dos turnos alternos por idioma y una comprobación negativa para una oración narrativa nueva tras raya.
- Total definido: 59 text-quality + 8 style-metrics + 11 taxonomía = 78 pruebas. Suite completa pendiente.


### 2026-11-29 — Interrupción y reanudación narrativa
- Se añadieron cuatro escenarios de regresión: intervención continuada tras acotación, atribución interrumpida, narración reanudada tras atribución y narración reanudada después de una raya de cierre.
- La prueba verifica dos abstenciones y dos detecciones esperadas.
- Total definido: 60 text-quality + 8 style-metrics + 11 taxonomía = 79 pruebas. Suite completa pendiente.


### 2026-11-29 — Puntos suspensivos y límites de oración
- Se aclaró en el código que los puntos suspensivos no bastan para declarar un nuevo comienzo oracional.
- Se añadió una prueba multilingüe con tres atribuciones de diálogo y tres continuaciones expresivas, todas con abstención esperada.
- Total definido: 61 text-quality + 8 style-metrics + 11 taxonomía = 80 pruebas. Suite completa pendiente.


### 2026-11-29 — Fragmentos literarios y abstención
- Se añadieron nueve casos de prueba multilingües para fragmentos deliberados y estructuras elípticas, verificando que no reciban hallazgos automáticos de calidad superficial.
- Se documentó el límite actual: no existe un diagnóstico general de completitud sintáctica ni inferencia de intención del autor.
- Total definido: 62 text-quality + 8 style-metrics + 11 taxonomía = 81 pruebas. Suite completa pendiente.


### 2026-11-29 — Repetición enfática de partículas
- Se añadió abstención limitada para partículas afirmativas/negativas repetidas con coma en español, portugués e inglés.
- Se añadió control negativo para repetición sin coma, que continúa siendo candidata.
- Total definido: 63 text-quality + 8 style-metrics + 11 taxonomía = 82 pruebas. Suite completa pendiente.


### 2026-11-29 — Intensificadores enfáticos repetidos
- Se añadieron `muy/muito/tão/very/so` a la lista acotada de repeticiones enfáticas con coma.
- La lista se movió a una constante de módulo, evitando recrear conjuntos en cada par de tokens.
- Se añadió prueba multilingüe y control negativo con sustantivo repetido.
- Total definido: 64 text-quality + 8 style-metrics + 11 taxonomía = 83 pruebas. Suite completa pendiente.


### 2026-11-29 — Repetición literal de frases breves
- Se añadió `repeated-phrase` para secuencias exactas de 2–5 tokens duplicadas tras coma.
- El hallazgo es informativo y no sugiere eliminar texto: puede ser énfasis, anáfora, estribillo o redundancia.
- Se añadieron pruebas de coincidencia exacta, offsets y controles negativos.
- Total definido: 66 text-quality + 8 style-metrics + 11 taxonomía = 85 pruebas. Suite completa pendiente.



### 2026-11-29 — Límites de secuencia en repeated-phrase
- **Problema:** la comparación por tokens podía considerar frases con puntuación interna o saltos de línea como secuencias equivalentes, aunque no fueran unidades contiguas comparables.
- **Cambio:** cada frase debe contener palabras separadas solo por espacios horizontales; las dos apariciones deben separarse por coma y espacios horizontales. No cruza puntuación interna ni saltos de línea.
- **Pruebas añadidas:** cuatro abstenciones (coma interna, punto interno, salto de párrafo y salto dentro de frase) y una detección positiva de cinco palabras con comprobación de evidencia exacta.
- **Recuento:** 68 text-quality + 8 style-metrics + 11 taxonomía = 87 pruebas definidas. Suite completa pendiente.
- **Alcance:** solo archivos dentro de `3/`; no se modifica el contrato común ni se añade una operación nueva.



### 2026-11-29 — Protección de repetición retórica y diálogo
- **Objetivo:** asegurar que las coincidencias literales no se conviertan en recomendaciones automáticas de supresión.
- **Pruebas añadidas:** ejemplos en español, portugués e inglés de fórmula narrativa, insistencia y diálogo; cada uno debe permanecer como candidato informativo, sin reemplazo ni inserción.
- **Criterio:** el analizador detecta coincidencia literal, pero no adjudica intención retórica.
- **Recuento:** 69 text-quality + 8 style-metrics + 11 taxonomía = 88 pruebas definidas. Suite completa pendiente.
- **Alcance:** solo pruebas y documentación dentro de `3/`; sin cambios de contrato ni operación pública.



### 2026-11-29 — Repetición literal entre oraciones consecutivas
- **Capacidad:** `repeated-phrase` compara ahora frases breves literales de 2–5 palabras separadas por coma o por cierre de oración inmediato (punto, interrogación o exclamación).
- **Explicación:** en límites entre oraciones explicita que la repetición puede ser recapitulación, énfasis, anáfora o redundancia; no infiere intención.
- **Pruebas añadidas:** repetición literal de oración con offsets exactos; paráfrasis y repetición distante como negativos; puntos suspensivos y saltos de línea como negativos.
- **Límite:** no hay detección semántica de paráfrasis ni análisis de contexto narrativo; no se recomienda borrar.
- **Recuento:** 72 text-quality + 8 style-metrics + 11 taxonomía = 91 pruebas definidas. Suite completa pendiente.
- **Alcance:** solo archivos dentro de `3/`; sin cambios al contrato común ni a la carpeta 2.


### 2026-11-29 — Primer adaptador de contexto de Inteligencia Narrativa
- **Inspección:** Carpeta 2 expone `discoverEntityMentions` con estado supported/ambiguous, candidatos entityId/entityKind y evidencia documental. Su adaptador actual no expone una salida tipada de afirmaciones/ideas/eventos apta para evaluar redundancia semántica.
- **Implementación:** `src/narrative-context.ts` agrupa menciones respaldadas por entityId, conserva evidencia exacta y excluye ambigüedades.
- **Validación:** proyecto, documento, revisión, offsets UTF-16, extracto literal, duplicados y límite de 10.000 menciones.
- **Pruebas:** 10 regresiones definidas para recurrencia, homónimos, separación de identidades, evidencia incorrecta, umbrales, determinismo e inmutabilidad.
- **No se amplía el adaptador de operaciones:** el módulo se exporta, pero no se anuncia como capability ni se ejecuta automáticamente.
- **Límite:** recurrencia de una entidad no equivale a redundancia de información. La evaluación semántica espera una interfaz narrativa upstream más rica.
- **Recuento definido:** 101 pruebas. Suite integral pendiente.


### 2026-11-29 — Contrato tipado de referencias a afirmaciones narrativas
- **Objetivo:** preparar una interfaz estricta para que Carpeta 3 consuma afirmaciones, acontecimientos e ideas ya identificados por Inteligencia Narrativa, sin volver a extraerlos.
- **Problema:** la inspección de `2/src/index.ts` confirma que la API actual exporta menciones nominales, descripciones candidatas y candidatos gramaticales; no exporta una identidad tipada de afirmaciones/eventos/ideas.
- **Decisión:** introducir un DTO serializable en Carpeta 3 con identidad estable, tipo de afirmación, estado de evidencia, relación explícita y evidencia literal. La fuente debe etiquetar `unknown` cuando no pueda justificar una relación.
- **Archivos:** `src/narrative-propositions.ts`, `src/index.ts`, `tests/narrative-propositions.test.mjs`, `docs/CONTRATO_REFERENCIAS_AFIRMACIONES.md`, estado, plan y bitácora.
- **Implementación:** agrupa referencias respaldadas de una misma identidad, separa relaciones initial/repetition/recap/development/contradiction/resolution/unknown, excluye ambigüedades, valida revisión/offsets/extracto/duplicados/tipos y congela salida.
- **Pruebas añadidas:** 11 casos definidos para agrupamiento, relaciones, ambigüedad, identidades separadas, umbral, procedencia, extractos, tipos, duplicados, límites, determinismo e inmutabilidad.
- **Validación ejecutada:** revisión estática de contenido remoto y comprobación posterior de archivos; no se ejecutaron TypeScript, build ni suite Node.
- **Límites:** no hay productor upstream en Carpeta 2; no se afirma integración extremo a extremo ni se anuncia capability. Recurrencia no equivale a redundancia.
- **Recuento declarado:** 112 pruebas definidas (72 + 10 + 11 + 8 + 11); ejecución pendiente.
- **Compatibilidad:** contrato común 1.0.0 intacto; cambios confinados a Carpeta 3.


### 2026-11-29 — Auditoría de enlaces entre afirmaciones narrativas
- **Objetivo:** dar un paso adicional hacia la evaluación de trama sin duplicar extracción ni convertir relaciones provisionales en diagnósticos.
- **Problema:** el contrato de referencias de afirmaciones conserva `relatedAssertionId`, pero aún no existía un consumidor que comprobara si el destino aparece en el conjunto consultado. Ausencia en la entrada no significa ausencia en la obra.
- **Decisión:** construir un auditor de integridad referencial que clasifique enlaces como resueltos dentro de la entrada o dirigidos a identidades fuera de su alcance.
- **Archivos:** `src/narrative-relationship-audit.ts`, `src/index.ts`, `tests/narrative-relationship-audit.test.mjs`, `docs/AUDITORIA_ENLACES_NARRATIVOS.md`, estado, plan y bitácora.
- **Implementación:** valida snapshot, evidencia exacta, estado, tipo y relación, excluye referencias ambiguas, rechaza enlaces autorreferenciales y duplicados, ordena y congela el resultado.
- **Pruebas añadidas:** 10 casos definidos sobre enlaces presentes/externos, etiquetas de contradicción y resolución, ambigüedad, autorreferencia, duplicados, evidencia, determinismo y límites.
- **Validación real:** relectura posterior de archivos en `main`; no se ejecutaron typecheck, build ni pruebas Node.
- **Límites:** no determina si una contradicción es real ni si un arco está cerrado; no detecta cabos sueltos. La fuente de afirmaciones y relaciones aún no está disponible en la API pública de Carpeta 2.
- **Recuento:** 122 pruebas definidas (112 anteriores + 10 nuevas); ejecución pendiente.
- **Compatibilidad:** no se modifica el contrato común 1.0.0 ni el adaptador; todos los cambios permanecen en Carpeta 3.


### 2026-11-29 — Auditoría de orden narrativo y cronología
- **Objetivo:** preparar una evaluación de flashbacks, anticipaciones y secuencias temporales sin confundir estructura no lineal con errores de continuidad.
- **Decisión:** separar orden de presentación (posición de evidencia en el snapshot) y orden cronológico interno (`chronologyOrder`), agrupando por `timelineId` emitido por la fuente.
- **Implementación:** `src/narrative-timeline.ts` valida snapshot, evidencia, IDs, enteros de orden, duplicados y presupuesto; excluye ambiguos; informa inversiones sin emitir juicios editoriales.
- **Pruebas añadidas:** 11 casos definidos para inversión, orden concordante, líneas temporales independientes, empates, ambigüedad, duplicados, procedencia, validación, determinismo e inmutabilidad y presupuesto.
- **Documentación:** `docs/AUDITORIA_CRONOLOGIA_NARRATIVA.md`; export y actualización de estado/plan/bitácora.
- **Límites:** Carpeta 2 todavía no exporta `timelineId` ni `chronologyOrder` para eventos. No hay integración de extremo a extremo. Una inversión puede ser flashback, anticipación, recuerdo, montaje, revelación o dato incorrecto; no es un defecto por sí sola.
- **Validación:** archivos publicados y releídos desde `main`; no se ejecutaron TypeScript, build ni suite Node.
- **Recuento:** 133 pruebas definidas (122 anteriores + 11 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities públicas no se modifican.


### 2026-11-29 — Auditoría de progresión de motivaciones de personajes
- **Objetivo:** facilitar la revisión de objetivos y motivaciones a lo largo del arco de cada personaje sin confundir evolución deliberada con inconsistencia.
- **Contrato:** `characterId`, `motivationId`, estado de evidencia, fase de origen y evidencia exacta del snapshot.
- **Fases:** initial, reaffirmed, challenged, changed, abandoned, fulfilled y unknown.
- **Implementación:** `src/character-motivation-audit.ts` agrupa por personaje/motivación, ordena por posición narrativa y genera señales revisables para fases de cambio/desafío/abandono/cumplimiento/no clasificadas. Preserva las dos evidencias comparadas.
- **Pruebas definidas:** 10 casos de cambio, abandono, reafirmación, separación de personajes/objetivos, ambigüedad, fase desconocida, duplicados, evidencia ajena, validación y determinismo/inmutabilidad.
- **Documentación:** `docs/AUDITORIA_MOTIVACIONES_PERSONAJES.md`; export y actualización de estado/plan/bitácora.
- **Límites:** la fuente pública actual de Carpeta 2 no proporciona motivaciones y fases tipadas. No hay integración extremo a extremo. No se infieren estados psicológicos ni se declara inconsistencia.
- **Validación:** archivos publicados; falta ejecutar build, typecheck y suite completa.
- **Recuento:** 143 pruebas definidas (133 anteriores + 10 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; no se modifican contrato común ni capabilities del adaptador.


### 2026-11-29 — Auditoría de acciones, motivaciones y consecuencias
- **Objetivo:** revisar si las acciones de los personajes guardan relación con sus objetivos y qué consecuencias se les atribuyen, sin inferir causalidad ni declarar errores automáticamente.
- **Contrato:** identidad de personaje/acción, enlace opcional a motivación y relación explícita; enlace opcional a consecuencia con etiqueta de relación.
- **Relaciones:** supports, advances, conflicts, abandons, unrelated, unknown; para consecuencias, causes, contributes-to, enables, prevents, unknown.
- **Implementación:** `src/character-action-audit.ts` valida referencias y evidencia, excluye ambiguas y genera señales de revisión para conflictos, abandono y enlaces sin clasificar.
- **Pruebas definidas:** 11 casos de conflicto, abandono, alineación, ausencia de enlace, relaciones desconocidas, etiquetas causales, ambigüedad, duplicados, evidencia, validación y determinismo.
- **Documentación:** `docs/AUDITORIA_ACCIONES_CONSECUENCIAS.md`; export y actualización de estado/plan/bitácora.
- **Límites:** las relaciones y causalidad proceden de la fuente; no son inferidas ni confirmadas por este módulo. Carpeta 2 no ofrece aún el contrato productor completo. Sin integración extremo a extremo.
- **Validación:** archivos publicados; build, typecheck y suite completa no ejecutados.
- **Recuento:** 154 pruebas definidas (143 anteriores + 11 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; no se modifica contrato común ni capabilities anunciadas.


### 2026-11-29 — Auditoría del conocimiento de personajes
- **Objetivo:** revisar continuidad de lo que los personajes saben, cuándo lo saben y cómo clasifican la información.
- **Problema detectado:** sin separar adquisición, uso, duda, corrección y estatus epistemológico, se confunden rumores, sospechas, engaños y hechos; inferir conocimiento por ausencia sería inseguro.
- **Decisión técnica:** consumir eventos ya identificados por la fuente, con personaje, identidad de información, línea temporal, orden cronológico, tipo de evento, clasificación epistemológica y evidencia literal.
- **Implementación:** `src/character-knowledge-audit.ts`; señales para uso anterior a la primera adquisición registrada, dependencia de rumor/sospecha/engaño, estatus desconocido y correcciones de clasificación.
- **Pruebas añadidas:** 12 casos sobre cronología, uso posterior, rumor/sospecha/engaño, mención/investigación, estatus desconocido, corrección, aislamiento, ambigüedad, duplicados, evidencia, validación y determinismo.
- **Documentación:** `docs/AUDITORIA_CONOCIMIENTO_PERSONAJES.md`; export público y estado/plan/bitácora actualizados.
- **Corrección de fixture:** el pasaje «Mara corrige el dato.» comienza en el offset UTF-16 65 del texto de prueba.
- **Límites:** las etiquetas y el orden proceden de la fuente; no se determina la verdad, la fiabilidad del narrador ni el conocimiento real. No inferir secretos ni ausencias. Carpeta 2 aún no exporta el productor tipado.
- **Validación:** archivos publicados y releídos desde `main`; build, typecheck y suite completa no ejecutados.
- **Recuento:** 166 pruebas definidas (154 anteriores + 12 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de memoria y continuidad de recuerdos
- **Objetivo:** distinguir conocimiento y memoria, y revisar cómo se forman, evocan, utilizan, olvidan, corrigen o disputan los recuerdos de cada personaje.
- **Problema detectado:** tratar toda referencia conocida como recuerdo propio puede producir falsos positivos; el origen del recuerdo y la cronología deben ser explícitos.
- **Decisión técnica:** consumir eventos aportados por la fuente con personaje, identidad del recuerdo, línea temporal, orden cronológico, tipo de evento, origen y evidencia literal.
- **Implementación:** `src/character-memory-audit.ts`; señales para uso antes de formación, uso tras olvido, origen no clasificado, corrección y disputa.
- **Pruebas añadidas:** 13 casos de formación, olvido, restauración, mención/investigación, origen desconocido, corrección, disputa, aislamiento, ambigüedad, duplicados, evidencia, validación y determinismo.
- **Fixture:** offsets UTF-16 del texto de prueba corregidos: segundo pasaje desde 25, tercero desde 50 y cuarto desde 85.
- **Documentación:** `docs/AUDITORIA_MEMORIA_PERSONAJES.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** no se determina la verdad del recuerdo, quién miente ni la psicología; no se infieren recuerdos por ausencia. Carpeta 2 no expone todavía el contrato productor tipado.
- **Validación:** archivos publicados y releídos desde `main`; build, typecheck y suite completa no ejecutados.
- **Recuento:** 179 pruebas definidas (166 anteriores + 13 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de relaciones entre personajes
- **Objetivo:** seguir la evolución de vínculos entre personajes y revisar transiciones con evidencia anterior y actual.
- **Problema detectado:** mezclar perspectivas puede atribuir reciprocidad inexistente; fusionar relaciones o líneas temporales distintas produce falsos positivos.
- **Decisión técnica:** consumir eventos fuente con relación estable, personaje observador, contraparte, timeline, orden, tipo relacional, tipo de evento y evidencia exacta.
- **Implementación:** `src/character-relationship-audit.ts`; señales para cambio de categoría, traición, reconciliación, ruptura, redefinición y clasificación desconocida.
- **Pruebas añadidas:** 13 casos sobre cambios, eventos relacionales, perspectivas, aislamiento, ambigüedad, autorrelaciones, duplicados, evidencia, validación y determinismo.
- **Fixture:** offsets UTF-16 comprobados y corregidos: segundo pasaje 21, tercero 45 y cuarto 66.
- **Documentación:** `docs/AUDITORIA_RELACIONES_PERSONAJES.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** una transición no es incoherencia por sí sola; las perspectivas no se fusionan ni se infiere reciprocidad. Carpeta 2 aún no expone el productor tipado completo.
- **Validación:** archivos publicados y releídos desde `main`; build, typecheck y suite completa no ejecutados.
- **Recuento:** 192 pruebas definidas (179 anteriores + 13 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de evolución individual de personajes
- **Objetivo:** revisar transformaciones de personalidad, valores, principios, comportamiento, miedos, conflictos internos, patrones emocionales y creencias.
- **Problema detectado:** las auditorías de motivación, memoria, acciones y relaciones cubren dominios distintos; no bastan para revisar la progresión de aspectos personales estables. Tampoco se debe inferir psicología desde una frase aislada.
- **Decisión técnica:** consumir eventos explícitos con IDs estables de personaje/aspecto, categoría, timeline, orden cronológico de fuente, fase y evidencia.
- **Implementación:** `src/character-development-audit.ts`; señales para desafío, cambio, reversión, abandono, adopción, resolución, cambio de categoría y desconocido.
- **Pruebas añadidas:** 13 casos sobre transiciones, categorías, aislamiento, ambigüedad, duplicados, evidencia, validación, cronología, inmutabilidad y no mutación.
- **Documentación:** `docs/AUDITORIA_EVOLUCION_PERSONAJES.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** no diagnostica ni infiere estados internos, motivos o causas; la ausencia de mención no demuestra desaparición de un rasgo. Las transiciones son señales de revisión, no errores.
- **Validación:** publicación y relectura desde `main`; build, typecheck y suite completa no ejecutados.
- **Recuento:** 205 pruebas definidas (192 anteriores + 13 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de diálogos y conocimiento compartido
- **Objetivo:** revisar continuidad del conocimiento en conversaciones y coherencia estructural de enlaces pregunta-respuesta.
- **Problema detectado:** el análisis de conocimiento/memoria no valida la estructura del turno conversacional ni enlaza preguntas con respuestas; inferir esos enlaces por proximidad puede crear falsos positivos.
- **Decisión técnica:** consumir intervenciones ya segmentadas con hablante, destinatario, tipo, cronología, estado de conocimiento previo declarado por la fuente e ID explícito de pregunta respondida.
- **Implementación:** `src/character-dialogue-audit.ts`; revisa desconocimiento explícito del destinatario, enlaces ausentes/fuera de timeline, respuestas anteriores y participantes incompatibles.
- **Pruebas añadidas:** 14 casos sobre conocimiento previo, orden, participantes, enlaces, aislamiento de timeline, ambigüedad, duplicados, evidencia exacta, validación, presupuesto e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_DIALOGOS_CONOCIMIENTO.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** no interpreta contenido semántico, no deduce adquisición de secretos ni mentiras, y no empareja por proximidad. Enlaces no presentes en el lote pueden existir en otra parte de la obra.
- **Validación:** publicación y relectura desde `main`; build, typecheck y suite completa no ejecutados.
- **Recuento:** 219 pruebas definidas (205 anteriores + 14 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría estructural de calidad de diálogos
- **Objetivo:** agregar controles observables de estructura conversacional sin presentar heurísticas como juicios literarios definitivos.
- **Problema detectado:** las métricas generales de estilo no separan turnos por hablante ni verifican preguntas/respuestas enlazadas; la similitud léxica por sí sola no representa una voz completa.
- **Decisión técnica:** consumir turnos segmentados y atribuidos por la fuente; limitar resultados a métricas y señales revisables.
- **Implementación:** `src/dialogue-quality-audit.ts`: repetición exacta normalizada, monólogo por umbral configurable, pregunta sin respuesta enlazada en escena y posible solapamiento de vocabulario entre voces con muestra mínima.
- **Pruebas añadidas:** 15 casos sobre repetición, normalización, longitud, enlaces, escenas, perfiles, muestra insuficiente, presupuesto de texto, validación, ambigüedad e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_CALIDAD_DIALOGOS.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** no evalúa naturalidad, pertinencia semántica, emoción, pragmática, registro o calidad de voz; no concluye que un diálogo esté mal escrito.
- **Validación:** offsets de evidencia revisados contra fixture; publicación y relectura desde `main`. Build, typecheck y suite completa no ejecutados.
- **Recuento:** 234 pruebas definidas (219 anteriores + 15 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría del flujo conversacional
- **Objetivo:** añadir señales observables de reiteración, exposición concentrada y transiciones temáticas abruptas sin pretender resolver la semántica del diálogo.
- **Problema detectado:** las métricas de turnos existentes no distinguen información que el destinatario ya conoce ni disponen de anotaciones de función conversacional/tema. Inferirlas solo por palabras generaría falsos positivos.
- **Decisión técnica:** exigir IDs estables de información, estado de conocimiento del destinatario, funciones conversacionales, temas y tipo de transición aportados por la fuente.
- **Implementación:** `src/conversation-flow-audit.ts`; detecta reutilización de información conocida, secuencias de exposición, cambios de tema marcados no señalizados y secuencias etiquetadas como repetición.
- **Pruebas añadidas:** 14 casos sobre conocimiento, estados excluidos, destinatario obligatorio, umbrales, cambios señalizados/no señalizados, repetición, aislamiento de escenas, ambigüedad, evidencia, IDs, enums, presupuestos e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_FLUJO_CONVERSACIONAL.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** no infiere naturalidad, intención, tema, conocimiento, exposición o progreso semántico. Las señales requieren revisión contextual.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni suite Node.
- **Recuento:** 248 pruebas definidas (234 anteriores + 14 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de exposición narrativa y equilibrio de escena
- **Objetivo:** medir distribución de narración y diálogo y localizar información compartida entre ambos formatos sin emitir juicios literarios automáticos.
- **Problema detectado:** métricas de estilo generales no cuantifican la proporción por escena ni enlazan la misma pieza informativa entre narración y diálogo.
- **Decisión técnica:** consumir bloques ya segmentados, con modo explícito y evidence; la equivalencia informativa solo se reconoce por IDs estables aportados por la fuente.
- **Implementación:** `src/narrative-exposition-audit.ts`: distribución de palabras por escena, repetición cruzada por informationId y señales configurables de predominio narrativo/dialogado con tamaño mínimo de muestra.
- **Pruebas añadidas:** 13 casos de cruce informativo, IDs distintos, proporciones, umbrales, escenas, ambigüedad, evidencia, duplicados, enums, límites, preservación de evidencias e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_EXPOSICION_NARRATIVA.md`; export público y estado/plan/bitácora actualizados.
- **Límites:** no infiere segmentación, información equivalente, contexto ausente, calidad descriptiva, naturalidad ni ritmo estético. Predominio no significa defecto.
- **Validación:** archivos publicados y relectura desde `main`; offsets de fixtures revisados por literal. No se ejecutaron build, typecheck ni tests.
- **Recuento:** 261 pruebas definidas (248 anteriores + 13 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de lagunas de contexto narrativo
- **Objetivo:** distinguir contexto ausente, información presentada después del pasaje que la requiere, misterio deliberado y casos no verificables.
- **Problema detectado:** una simple ausencia de referencia no demuestra una laguna; las revelaciones tardías pueden ser recursos narrativos intencionales.
- **Decisión técnica:** consumir dependencias semánticas ya anotadas por la fuente, con estado explícito e identidad estable de información. Exigir evidencia del pasaje dependiente y, cuando corresponda, del pasaje que presenta el dato.
- **Implementación:** `src/narrative-context-gap-audit.ts`; estados available-before, introduced-later, missing, intentionally-withheld y unknown. Conteos y señales diferenciadas, validación de orden, evidencia exacta, límites e inmutabilidad.
- **Pruebas añadidas:** 14 casos para estados, orden temporal, evidencia, ambigüedad, duplicados, enums, límites y determinismo.
- **Documentación:** `docs/AUDITORIA_LAGUNAS_CONTEXTO.md`; export, estado y plan actualizados.
- **Límites:** no deduce necesidades del lector, no diagnostica automáticamente confusión, no considera misterio un error y no infiere relaciones causales. La evaluación depende del alcance y la calidad de anotaciones upstream.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 275 pruebas definidas (261 anteriores + 14 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de preparación y resolución narrativa
- **Objetivo:** revisar si las revelaciones y resoluciones narrativas tienen preparación identificada y si los setups declarados pendientes reciben payoff.
- **Problema detectado:** no debe inferirse una promesa, pista o sorpresa a partir de una ausencia textual; una sorpresa intencional no equivale a solución arbitraria.
- **Decisión técnica:** consumir beats setup/payoff y vínculos tipados proporcionados por la fuente narrativa, con threadId y beatId estables, evidencia literal y valoraciones explícitas.
- **Implementación:** `src/narrative-preparation-audit.ts`: clasifica preparación, sorpresa intencional y desconocido; conserva estados de setup resuelto, en curso, abierto deliberadamente, pendiente y desconocido; señala falta de preparación anotada, orden textual invertido, setup pendiente y resolución parcial.
- **Pruebas añadidas:** 15 casos para preparación, sorpresa, incertidumbre, pendiente, enlaces, orden, resolución parcial, estados abiertos, ambigüedad, evidencia, validación, duplicados, aislamiento y límites.
- **Documentación:** `docs/AUDITORIA_PREPARACION_RESOLUCION.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no descubre pistas ni promesas, no juzga mérito artístico ni convierte flashbacks, sorpresas intencionales o finales abiertos en errores. La ausencia en un lote parcial no demuestra abandono.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 290 pruebas definidas (275 anteriores + 15 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de subtramas y líneas narrativas
- **Objetivo:** seguir la trayectoria de subtramas, misterios, objetivos y conflictos sin confundir una pausa con abandono.
- **Problema detectado:** la ausencia de eventos en una extracción parcial no demuestra que una línea narrativa haya desaparecido; reabrir una trama resuelta puede ser una decisión deliberada.
- **Decisión técnica:** consumir eventos tipados por la fuente con threadId, timelineId, eventId, chronologyOrder, cobertura declarada y evidencia exacta.
- **Implementación:** `src/narrative-subplot-audit.ts`: resume líneas narrativas y señala pausa al final solo con cobertura completa, abandono explícito, actividad posterior a resolución y reapertura posterior a abandono.
- **Pruebas añadidas:** 16 casos de trayectoria, cobertura, pausa, abandono, reapertura, resolución, estados abiertos, aislamiento, ambigüedad, evidencia, enums, duplicados, cronología, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_SUBTRAMAS_LINEAS_NARRATIVAS.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no descubre subtramas ni interpreta su importancia; la fuente upstream debe asignar IDs, eventos y cobertura. Una señal es motivo de revisión, no veredicto editorial.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 306 pruebas definidas (290 anteriores + 16 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de causalidad narrativa
- **Objetivo:** revisar relaciones entre acontecimientos y consecuencias sin confundir secuencia, correlación y causalidad.
- **Problema detectado:** la mera proximidad textual o sucesión temporal no demuestra que un acontecimiento cause otro; los sucesos independientes tampoco son errores.
- **Decisión técnica:** consumir eventos y vínculos causales anotados por la fuente, con IDs estables, timelineId, orden cronológico y evidencia literal de la relación.
- **Implementación:** `src/narrative-causality-audit.ts`: diferencia causes, contributes-to, enables, prevents, correlates-with y unknown; revisa causas no identificadas, vínculos cronológicamente invertidos y anotaciones no verificables.
- **Pruebas añadidas:** 16 casos para cadenas causales, correlación, contribución, habilitación, independencia, desconocido, ausencia con cobertura completa, cronología, ambigüedad, integridad referencial, evidencia, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_CAUSALIDAD_NARRATIVA.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no deduce causalidad del texto, no juzga plausibilidad ni intención, y no modifica el manuscrito. Carpeta 2 debe suministrar relaciones y evidencia.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 322 pruebas definidas (306 anteriores + 16 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de ritmo narrativo y tensión
- **Objetivo:** ofrecer métricas y señales de revisión para distribución de tensión y funciones narrativas entre escenas.
- **Problema detectado:** un ritmo adecuado depende del género, intención y estructura; una curva universal o un umbral rígido produciría falsos positivos. El módulo no debe inferir tensión solo por palabras o longitud.
- **Decisión técnica:** consumir escenas y beats anotados por fuente con IDs, orden, función, movimiento, nivel 0..10, recuento de palabras y evidencia exacta.
- **Implementación:** `src/narrative-rhythm-audit.ts`: medias/rangos de tensión, densidad de beats, distribución de funciones, saltos entre escenas, escenas extensas con tensión alta y picos sin liberación posterior anotada.
- **Pruebas añadidas:** 17 casos de métricas, exclusión de ambiguos, umbrales, cambios de tensión, picos/liberaciones, evidencia, pertenencia, enums, duplicados, cronología, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_RITMO_TENSION.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no juzga aburrimiento, lentitud, exceso de tensión o calidad; las anotaciones y el contexto de género deben proceder de la fuente y de revisión editorial. No modifica el manuscrito.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 339 pruebas definidas (322 anteriores + 17 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de profundidad y evolución de conflictos
- **Objetivo:** evaluar cómo se desarrollan los conflictos identificados a lo largo de la obra y distinguir introducción, obstáculos, escalada, reveses, puntos de giro, confrontación, transformación, pausa y resolución.
- **Problema detectado:** la carpeta ya sigue líneas narrativas y preparación/resolución, pero faltaba un informe especializado en progresión de conflictos y consecuencias dramáticas. No debía duplicar la extracción upstream ni asumir que todo conflicto debe resolverse.
- **Decisión técnica:** consumir eventos tipados por conflicto y cronología, con papel central/secundario, expectativa explícita de desarrollo, efecto, intensidad anotada, participantes y evidencia textual exacta.
- **Implementación:** `src/narrative-conflict-audit.ts`, con resúmenes, obstáculos, escaladas, puntos de giro, participantes e intensidad media/máxima; señales condicionadas por cobertura y anotaciones explícitas.
- **Pruebas añadidas:** 17 casos de desarrollo esperado, cobertura parcial/completa, resolución, abandono, apertura intencional, reanudación, estancamiento, ambigüedad, evidencia, enums, participantes, duplicados, cronología, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_PROFUNDIDAD_CONFLICTOS.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no descubre conflictos ni juzga satisfacción dramática; una secuencia estancada o una resolución rápida puede ser deliberada. No modifica el manuscrito.
- **Validación:** archivos publicados y releídos desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 356 pruebas definidas (339 anteriores + 17 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría de agencia narrativa y participación de personajes
- **Objetivo:** complementar los análisis de motivaciones, acciones, consecuencias, rasgos y relaciones con una vista integrada de la participación funcional del personaje en la trama.
- **Problema detectado:** los auditores especializados ya examinan dimensiones separadas; faltaba resumir su efecto narrativo conjunto sin repetir extracción semántica.
- **Decisión técnica:** consumir eventos anotados de decisión, acción, negativa, sacrificio, iniciativa, reacción, consecuencia, punto de giro, resultado de objetivo y transformación, con enlaces de agencia tipados y expectativa explícita.
- **Implementación:** `src/character-narrative-agency-audit.ts`, con métricas por personaje/línea temporal y señales condicionadas por cobertura y anotaciones.
- **Pruebas añadidas:** 16 casos de métricas, expectativas, impacto, consecuencia, roles, ambigüedad, evidencia, validación, límites y salida inmutable.
- **Documentación:** `docs/AUDITORIA_AGENCIA_NARRATIVA_PERSONAJES.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no infiere causalidad ni decide si un personaje debe actuar más; agencia indirecta, colectiva o reactiva puede ser intencional. No modifica el manuscrito.
- **Validación:** publicación y relectura desde `main`; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 372 pruebas definidas (356 anteriores + 16 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato común y capabilities del adaptador sin cambios.


### 2026-11-29 — Auditoría cruzada de objetivos, decisiones y consecuencias
- **Objetivo:** comprobar coherencia relacional entre lo que persigue un personaje, las decisiones que toma y los resultados que se les atribuyen.
- **Solapamiento evitado:** los módulos existentes ya auditan progresión de motivaciones, enlaces de acciones y causalidad; este módulo solo valida cruces y referencias explícitas entre esas anotaciones.
- **Implementación:** `src/character-goal-decision-audit.ts`, con colecciones separadas de objetivos, decisiones y consecuencias, referencias bidireccionales, identidad de personaje/línea temporal y orden cronológico.
- **Señales:** decisión contraria/abandono del objetivo, consecuencia esperada ausente, consecuencia sin decisión enlazada, objetivo cumplido sin resultado enlazado, resultado esperado no observado y referencias cruzadas inconsistentes.
- **Pruebas añadidas:** 16 casos de métricas, alineación, cobertura, enlaces, cronología, ambigüedad, evidencia, validación, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_OBJETIVOS_DECISIONES_CONSECUENCIAS.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no deduce motivaciones ni causalidad; contradicción puede ser intencional. No modifica el manuscrito.
- **Validación:** archivos publicados en `main`; no se ejecutaron build, typecheck ni tests integrales.
- **Recuento:** 388 pruebas definidas (372 anteriores + 16 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato y capabilities sin cambios.


### 2026-11-29 — Auditoría de interacción entre personajes y conflictos
- **Objetivo:** examinar cómo interviene cada personaje en los conflictos y cómo se relaciona con los demás participantes.
- **Solapamiento evitado:** reutiliza eventos, participantes y relaciones anotados por los módulos existentes; no crea un segundo detector de conflictos ni de relaciones.
- **Implementación:** `src/character-conflict-interaction-audit.ts`, con registros de eventos e interacciones, referencias estables y resúmenes por conflicto/personaje.
- **Señales:** participantes/eventos sin interacción registrada, actor no participante, referencias inexistentes, interacción posterior a resolución, cambio relacional sin ID y efecto explícitamente no identificado.
- **Pruebas añadidas:** 14 casos de métricas, roles, referencias, cronología, ambigüedad, evidencia, validación, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_INTERACCION_PERSONAJES_CONFLICTOS.md`; export, estado, plan y bitácora actualizados.
- **Límites:** ausencia de anotación no demuestra pasividad; intervención no demuestra causalidad. No modifica el manuscrito.
- **Validación:** publicación en `main` y relectura pendiente; no se ejecutaron build, typecheck ni tests.
- **Recuento:** 402 pruebas definidas (388 anteriores + 14 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato y capabilities sin cambios.


### 2026-11-29 — Auditoría de propagación de consecuencias entre personajes
- **Objetivo:** seguir repercusiones narrativas entre personajes y reconocer cadenas y ramificaciones de impactos anotados.
- **Solapamiento evitado:** reutiliza eventos, consecuencias, personajes y vínculos existentes; no vuelve a inferir acciones, causalidad, motivaciones ni relaciones.
- **Implementación:** `src/character-consequence-propagation-audit.ts`, con impactos dirigidos, IDs progenitores, clases de efecto, resumen por personaje y cadenas.
- **Señales:** progenitor inexistente, línea temporal incompatible, identidad intermediaria no coincidente, orden cronológico inválido, ciclo, efecto sin clasificar y autoimpacto.
- **Pruebas añadidas:** 14 casos de cadenas, ramificaciones, métricas, referencias, cronología, ciclos, ambigüedad, evidencia, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_PROPAGACION_CONSECUENCIAS_PERSONAJES.md`; export, estado, plan y bitácora actualizados.
- **Límites:** una cadena explícita no demuestra causalidad real ni intención; no modifica el manuscrito.
- **Validación:** publicación en `main` y relectura posterior; no se ejecutaron build, typecheck ni tests integrales.
- **Recuento:** 416 pruebas definidas (402 anteriores + 14 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato y capabilities sin cambios.


### 2026-11-29 — Auditoría de repercusiones entre líneas narrativas
- **Objetivo:** representar cómo eventos de una línea argumental repercuten en otra, conectando trama principal, subtramas, misterios, objetivos y conflictos.
- **Solapamiento evitado:** consume eventos y líneas ya identificados; no vuelve a descubrir subtramas ni evaluar su trayectoria interna.
- **Implementación:** `src/narrative-thread-impact-audit.ts`, con vínculos entre eventos fuente/destino, clases de repercusión, relación directa/indirecta y personajes afectados.
- **Validaciones:** existencia de eventos, coherencia de IDs de línea, cronología, línea temporal, evidencia exacta, duplicados, límites y exclusión de ambiguos.
- **Pruebas añadidas:** 15 casos para conexiones, métricas, clasificaciones, referencias, cronología, falsos cruces, cobertura, ambigüedad de eventos referenciados, evidencia, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_REPERCUSIONES_ENTRE_TRAMAS.md`; export, estado, plan y bitácora actualizados.
- **Límites:** un vínculo anotado no demuestra causalidad real; una línea sin enlace no es automáticamente defectuosa.
- **Validación:** publicación en `main` y relectura posterior; no se ejecutaron build, typecheck ni tests integrales.
- **Recuento:** 431 pruebas definidas (416 anteriores + 15 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato y capabilities sin cambios.


### 2026-11-29 — Auditoría de coherencia narrativa global
- **Objetivo:** proporcionar una vista transversal de las observaciones ya generadas por analizadores de personajes, relaciones, objetivos, decisiones, acciones, conflictos, subtramas, cronología, causalidad, preparación y consecuencias.
- **Solapamiento evitado:** no vuelve a extraer hechos ni a repetir análisis especializados; consume observaciones y enlaces explícitos.
- **Implementación:** `src/narrative-global-coherence-audit.ts`, con clústeres y relaciones contradicts/supports/depends-on/duplicates/amplifies/unknown.
- **Criterio conservador:** una contradicción solo se reporta cuando la relación supported está explícitamente anotada. Las dependencias temporales se evalúan solo con timeline y orden comparables.
- **Pruebas añadidas:** 16 casos para clústeres, relaciones, contradicciones explícitas, dependencias, timelines, referencias, ambigüedad, IDs duplicados, evidencia, límites e inmutabilidad.
- **Documentación:** `docs/AUDITORIA_COHERENCIA_NARRATIVA_GLOBAL.md`; export, estado, plan y bitácora actualizados.
- **Límites:** no infiere incoherencias a partir del texto, no prueba causalidad ni modifica el manuscrito.
- **Validación:** publicación en `main` y relectura posterior; no se ejecutaron build, typecheck ni tests integrales.
- **Recuento:** 447 pruebas definidas (431 anteriores + 16 nuevas); ejecución pendiente.
- **Compatibilidad:** cambios confinados a Carpeta 3; contrato y capabilities sin cambios.


### 2026-11-29 — Puente al contrato común de hallazgos
- Se revisaron `contracts.ts` y `finding-taxonomy.ts` antes de integrar; se reutiliza `EngineFinding<EditorialFindingValue>`, sin inventar otro contrato genérico.
- Añadida función `adaptEditorialFindingsForGlobalCoherence` en `narrative-global-coherence-audit.ts`.
- Se preservan procedencia (`auditId` + `finding.id`), dominio, severidad, sujetos, estados y todas las evidencias de cada hallazgo.
- Solo los estados `supported` y `ambiguous` ingresan; candidatos, insuficientes, rechazados y descartados por el usuario quedan excluidos con motivo.
- La observación global ahora valida una colección de evidencias en lugar de perder todas salvo una.
- Se añadieron 8 pruebas de integración: adaptación, estados, revisión humana, mapeo de dominios, duplicados y evidencia múltiple.
- Documentación ampliada en `docs/AUDITORIA_COHERENCIA_NARRATIVA_GLOBAL.md`.
- No se conectaron automáticamente analizadores especializados que todavía no emiten `EngineFinding`; esa migración se hará de forma incremental.
- Total acumulado: **455 pruebas definidas** (447 anteriores + 8 nuevas); build/typecheck/tests integrales no ejecutados.


### Corrección semántica de contexto entre auditorías
- La señal de observación sin contexto transversal ahora requiere una relación válida entre dos `auditId` diferentes; una relación dentro de una misma auditoría no se presenta como integración global.
- Se añadió una prueba de regresión.
- Recuento final de este ciclo: 25 pruebas definidas nuevas para el puente/módulo global; total acumulado **456** (431 anteriores + 25); ejecución automatizada pendiente.


### 2026-11-29 — Primer adaptador de salida de un analizador especializado
- Se creó `src/character-consequence-finding-adapter.ts` para convertir las señales de propagación de consecuencias entre personajes al contrato `EngineFinding<EditorialFindingValue>`.
- Reutiliza `createEditorialFinding` y la taxonomía editorial existente; no introduce otro formato de hallazgo.
- Se conserva evidencia exacta, IDs de impactos/personajes, auditoría de origen y versión del adaptador.
- Las conversiones permanecen `candidate/unreviewed`; la auditoría global no recibe automáticamente candidatos como observaciones confirmadas.
- Se mapearon señales temporales, de identidad, causalidad y clasificación. Los autoimpactos son informativos por poder representar cambios internos.
- Se añadieron 9 pruebas para correspondencias, evidencia, procedencia, rechazo de datos incompletos, política de candidato e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_PROPAGACION_PERSONAJES.md`.
- Total acumulado: **465 pruebas definidas** (456 anteriores + 9 nuevas); no se ejecutaron build, typecheck ni tests integrales.
- Se mantuvieron los cambios dentro de Carpeta 3.


### 2026-11-29 — Adaptador de repercusiones entre líneas narrativas
- Se añadió `src/narrative-thread-impact-finding-adapter.ts`, conectado al contrato editorial común y exportado desde el índice.
- Se mapearon las ocho clases de señales del analizador especializado a dominios y categorías existentes.
- Se preservan evidencias exactas y procedencia de líneas, eventos, vínculos y personajes.
- Todas las conversiones permanecen `candidate/unreviewed`; los candidatos no se incorporan a coherencia global como observaciones confirmadas.
- Se trataron como informativas las señales de cobertura incompleta, para no confundir ausencia de anotación con abandono narrativo.
- Se añadieron 9 pruebas para correspondencias, procedencia, evidencia, estados, omisiones e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_REPERCUSIONES_ENTRE_TRAMAS.md`.
- Total acumulado: **474 pruebas definidas** (465 + 9); build, typecheck y tests integrales no ejecutados.
- Cambios limitados a Carpeta 3.


### 2026-11-29 — Adaptador de causalidad narrativa
- Se creó `src/narrative-causality-finding-adapter.ts` y se exportó desde el índice público.
- Se mapearon las tres clases de señales de la auditoría causal: evento sin causa identificada bajo cobertura completa, vínculo que apunta hacia delante en el tiempo y vínculo causal desconocido/no verificado.
- Se conservan IDs de eventos, vínculo y relación, además de todas las evidencias aportadas por la fuente.
- Todas las conversiones permanecen `candidate/unreviewed`; no se crea causalidad a partir de correlación ni se alimenta la coherencia global con candidatos no revisados.
- Se añadieron 9 pruebas para correspondencias, procedencia, múltiples evidencias, validación de revisión, filtro global e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_CAUSALIDAD_NARRATIVA.md`.
- Total acumulado: **483 pruebas definidas** (474 + 9); build, typecheck y tests integrales no ejecutados.
- Cambios limitados a Carpeta 3.


### 2026-11-29 — Adaptador de conflictos narrativos
- Se creó `src/narrative-conflict-finding-adapter.ts` y se añadió su exportación pública.
- Se mapearon las cinco señales del auditor de conflictos a dominios y categorías editoriales: coherencia de trama, ritmo y continuidad.
- El abandono explícito se presenta como señal informativa, no como defecto; reanudación, estancamiento y resolución prematura permanecen sujetos a revisión humana.
- Se preservan IDs de conflicto/eventos, timeline, rol, métrica y todas las evidencias verificables.
- Se añadieron 11 pruebas de correspondencias, candidate-only, procedencia, revisión, filtro de coherencia global e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_CONFLICTOS_NARRATIVOS.md`.
- Total acumulado: **494 pruebas definidas** (483 + 11); no se afirma ejecución de build, typecheck ni suite integral.
- Cambios limitados a Carpeta 3.


### 2026-11-29 — Adaptador de preparación y resolución narrativa
- Se creó `src/narrative-preparation-finding-adapter.ts` y se añadió su exportación pública.
- Se mapearon las cuatro señales emitidas por `auditNarrativePreparation`: payoff sin preparación, payoff anterior al setup, setup pendiente y resolución parcial.
- Se conservan hilo, beats y todos los fragmentos de evidencia.
- Sorpresa intencional, preparación desconocida y estados ongoing/intentionally-open no generan advertencias por sí solos.
- Todas las conversiones permanecen `candidate/unreviewed`, excluidas de observaciones globales hasta revisión.
- Se añadieron 11 pruebas de correspondencias, evidencia, revisión, filtro global, determinismo e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_PREPARACION_RESOLUCION.md`.
- Total acumulado: **505 pruebas definidas** (494 + 11); no se afirma ejecución de build, typecheck ni suite integral.
- Cambios limitados a Carpeta 3.


### 2026-11-29 — Adaptador de subtramas y cabos narrativos
- Se creó `src/narrative-subplot-finding-adapter.ts` y se añadió su exportación pública.
- Se mapearon las cuatro señales de `auditNarrativeSubplots`: pausa al final del documento completo, abandono explícito, reanudación tras resolución y reapertura tras abandono.
- Se conservan hilo, cronología, tipo, eventos y todas las evidencias verificables.
- Una pausa o abandono se clasifica como informativo, no como olvido confirmado; intentionally-open y unknown no generan defectos por sí mismos.
- Todas las salidas permanecen `candidate/unreviewed`, excluidas de coherencia global hasta revisión.
- Se añadieron 11 pruebas de correspondencias, procedencia, evidencia, revisión, filtro global y determinismo.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_SUBTRAMAS_CABOS_NARRATIVOS.md`.
- Total acumulado: **516 pruebas definidas** (505 + 11); no se afirma ejecución de build, typecheck ni suite integral.
- Cambios limitados a Carpeta 3.


### 2026-11-29 — Adaptador de hallazgos de relaciones entre personajes

- Se creó `src/character-relationship-finding-adapter.ts` y se exportó desde el índice público.
- Se convirtieron las seis clases de transición del auditor relacional al contrato `EngineFinding<EditorialFindingValue>`.
- Cada hallazgo conserva las evidencias previa y actual, IDs de relación, personajes y acontecimientos; la fábrica común valida revisión y offsets exactos.
- Todas las salidas permanecen `candidate/unreviewed`; una traición, reconciliación, ruptura o cambio de clase no se declara defecto confirmado.
- Se añadieron diez pruebas para mapeos, evidencia doble, procedencia, validación de revisión, entradas inválidas, determinismo e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_RELACIONES_PERSONAJES.md`.
- Total acumulado: **526 pruebas definidas** (516 + 10); no se afirma ejecución de build, typecheck ni suite integral.
- La integración del productor upstream de relaciones permanece pendiente. Cambios limitados a Carpeta 3.


### 2026-11-29 — Adaptador de hallazgos de desarrollo de personajes

- Se creó `src/character-development-finding-adapter.ts` y se exportó desde el índice público.
- Se convirtieron las ocho señales de `auditCharacterDevelopment` al contrato `EngineFinding<EditorialFindingValue>`.
- Se conservan las evidencias anterior y actual, personaje, aspecto, timeline y eventos de origen.
- Todas las salidas permanecen `candidate/unreviewed`; una transformación, reversión, aceptación o abandono puede ser deliberado y no se etiqueta como defecto confirmado.
- Se añadieron diez pruebas para mapeos, severidades conservadoras, evidencia, procedencia, validación de revisión, entradas inválidas, determinismo e inmutabilidad.
- Documentación: `docs/ADAPTADOR_HALLAZGOS_DESARROLLO_PERSONAJES.md`.
- Total acumulado: **536 pruebas definidas** (526 + 10); no se afirma ejecución de build, typecheck ni suite integral.
- La integración del productor upstream permanece pendiente. Cambios limitados a Carpeta 3.


### 2026-11-30 — CI dedicado para Carpeta 3

- Se añadió `.github/workflows/area-3-quality.yml`, con disparadores para push a main, pull requests que modifiquen `3/**` y ejecución manual.
- El job ejecuta `npm run typecheck` y `npm test` dentro de `3`; no depende del pipeline de `base de datos/Motor-Literario/typescript`.
- Se quitó la configuración de caché basada en `3/package-lock.json`, que no está versionado.
- La primera ejecución se observó en estado `in_progress`; el resultado de validación sigue pendiente.


### 2026-11-30 — Primer diagnóstico de CI de Carpeta 3

- El workflow dedicado confirmó que el paquete puede instalar dependencias y arrancar el typecheck.
- La primera ejecución terminó en typecheck, antes de la suite, con errores distribuidos por varios auditores/adaptadores existentes: índices posiblemente indefinidos bajo `noUncheckedIndexedAccess`, tipos de discriminantes y colecciones.
- Se corrigió en el adaptador nuevo el estrechamiento de `reason` mediante validación de tipo y acceso tipado al mapa de correspondencias.
- Se añadió guarda de existencia para los eventos adyacentes en `character-development-audit.ts`.
- La reejecución posterior a estos dos cambios queda pendiente de resultado. No se afirma que el módulo completo compile ni que las 536 pruebas estén aprobadas.


### 2026-11-30 — Validación integral aprobada y correcciones de regresión

- Se corrigieron los accesos indexados potencialmente indefinidos y los discriminantes que el typecheck estricto detectó en los auditores y adaptadores de Carpeta 3.
- Se mantuvieron activos `strict`, `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`; no se relajó la configuración TypeScript.
- Se repararon varios tests con sintaxis inválida y fixtures cuya evidencia/offset no correspondía al snapshot.
- Se ajustaron fixtures para respetar el orden determinista de IDs y los casos lingüísticos de repetición enfática.
- Se corrigió el detector de ciclos del grafo de repercusiones: las aristas estructuralmente conectadas se incorporan al análisis de ciclos antes de excluirlas del grafo cronológico válido. Así, un ciclo puede notificarse aunque también exista una inversión cronológica.
- Se confirmó mediante GitHub Actions #46344114633 que typecheck, build y tests finalizaron correctamente.
- Resultado del Node Test Runner: **536 pruebas, 536 aprobadas, 0 fallidas**.
- Commit validado: `93b049f26c60981330e91ce1e473483a0c8cda26`.
- Próximo trabajo: integración real de productores upstream y pruebas de extremo a extremo entre carpetas 1, 2 y 3. No se duplicó extracción ni se modificaron las carpetas 1 y 2.


### 2026-11-29 — Primer adaptador de integración narrativa entre áreas

- **Objetivo:** conectar un productor real de Carpeta 2 con un consumidor existente de Carpeta 3 sin imports cruzados ni duplicación de extracción.
- **Fuente upstream inspeccionada:** `2/src/entity-mentions.ts`; productor `discoverEntityMentions`, versión de extractor 0.1.0. Su salida contiene `EngineFinding<EntityMentionValue>`, evidencia UTF-16 con documento/revisión y sin `projectId` dentro del objeto de evidencia.
- **Consumidor inspeccionado:** `3/src/narrative-context.ts`; `analyzeNarrativeEntityRecurrence` exige evidencia ligada a proyecto/documento/revisión y excluye menciones ambiguas.
- **Implementación:** `3/src/narrative-entity-mentions-adapter.ts` valida la salida serializada, confirma identidad del proyecto, documento y revisión, contrasta offsets/extractos contra el snapshot, comprueba candidatos, identificadores estables (incluidos IDs compuestos largos del extractor), superficie literal y procedencia, y adapta la evidencia al contrato local añadiendo el projectId ya validado.
- **Política:** solo los hallazgos supported se agrupan por entidad; ambiguous se excluye y cuenta. Se propagan estado partial, warnings y omissions upstream. No se ejecuta extracción ni resolución de identidad dentro de Carpeta 3.
- **Pruebas añadidas:** 16 escenarios en `3/tests/narrative-entity-mentions-adapter.test.mjs`: positivo, ambigüedad, parcialidad, aislamiento, evidencia alterada, rangos, estados/candidatos, procedencia, límites y determinismo.
- **Documentación:** `3/docs/ADAPTADOR_MENCIONES_ENTIDADES_CARPETA_2.md`; actualización del estado y plan.
- **Validación:** todavía pendiente de CI para el snapshot final. No se declara typecheck, build ni ejecución de las 552 pruebas. La base previa de 536 pruebas estaba aprobada en el CI #46344114633.
- **Límites:** solo se integra el productor nominal explícito disponible en Carpeta 2. No hay productores tipados disponibles/validados aquí para coreferencia, eventos, relaciones, diálogo o grafo unificado. El paquete 2 también registra pendiente su validación integral.
- **Restricción respetada:** todos los archivos modificados pertenecen a `3/`; no se cambió el contrato compartido ni archivos de las carpetas 1 y 2.

- **Commits de esta tanda:** implementación y pruebas `c2bcc1be29abdea5ef52575268b946a41f104e39`; documentación y sincronización del estado hasta `8be8c0d1e3d050506c9cbad83ffb54683872a729`.
- **CI:** el workflow de Carpeta 3 está configurado para ejecutarse en cada push a `main` que toque `3/**`. La consulta de estado disponible para el último commit no devolvió checks/statuses ni runs asociados; por eso la validación de las 13 pruebas nuevas continúa **sin confirmar** y no se atribuye ningún resultado.


### Endurecimiento del adaptador — mismo ciclo de trabajo

- Se ajustó la validación del identificador compuesto de hallazgo para aceptar IDs largos generados legítimamente por Carpeta 2, cuyos componentes incluyen proyecto, documento, revisión, offsets y lista de candidatos. Se mantiene un límite superior explícito de 1.500.000 unidades.
- Se separó la validación de mensajes diagnósticos de la validación de identificadores: advertencias/omisiones admiten hasta 1.000 entradas y 2.000 unidades por mensaje, preservando orden y duplicados sin tratarlos como IDs.
- Se añadieron 3 escenarios: ID compuesto largo realista, conservación de mensajes repetidos/largos y rechazo de mensajes excesivos. La suite específica del adaptador queda en 16 pruebas definidas.
- **Total documental:** 552 pruebas definidas (536 de la base previamente validada + 16 nuevas del adaptador). No se declara ejecutada la suite nueva.
- **CI del commit:** la consulta disponible sigue sin devolver checks/statuses ni runs para el commit final consultado. Typecheck/build y las 552 pruebas siguen pendientes de confirmación.


### 2026-11-29 — Adaptador de antecedentes pronominales desde Carpeta 2

- **Auditoría upstream:** se inspeccionó `2/src/pronoun-antecedents.ts` y sus pruebas. `discoverPronounAntecedentCandidates` recibe referencias pronominales explícitas de una capa previa, busca menciones nominales de personajes en el mismo párrafo y dentro de una ventana acotada, y produce estados candidate, ambiguous o insufficient-evidence. La compatibilidad gramatical queda `not-assessed` y la resolución `not-confirmed`.
- **Implementación:** se añadió `3/src/narrative-pronoun-antecedent-adapter.ts`. Convierte el resultado serializado en referencias de continuidad que conservan rol speaker/addressee, pronombre, candidatos, forma nominal, distancia y evidencias.
- **Validación de frontera:** comprueba snapshot exacto, offsets UTF-16, extractos literales, proyecto/documento/revisión, candidato de tipo character, distancia entre mención y pronombre, estado/cantidad de candidatos, conjunto de evidencias y procedencia del extractor. Las formas se comparan con NFC/minúsculas sin modificar la evidencia original.
- **Política:** no confirma correferencia, no elige entre candidatos ambiguos, no inventa antecedentes y no vuelve a ejecutar detección pronominal ni extracción nominal.
- **Pruebas:** 15 escenarios definidos en `3/tests/narrative-pronoun-antecedent-adapter.test.mjs`, incluidos casos positivos, ambiguos, no resueltos, parcialidad, aislamiento de revisión, evidencia alterada, distancia, estados inválidos, procedencia, límites y determinismo.
- **Documentación:** `3/docs/ADAPTADOR_ANTECEDENTES_PRONOMINALES_CARPETA_2.md`; índice público, estado, plan y README actualizados.
- **Validación de ejecución:** pendiente de confirmar en CI. No se declara typecheck, build ni tests ejecutados en este ciclo.
- **Recuento:** 567 pruebas definidas según el estado documental (552 anteriores + 15 nuevas); 536 pruebas base aprobadas en el CI histórico. Las 31 pruebas de los dos adaptadores añadidos después de ese CI necesitan ejecución conjunta.
- **Límite upstream:** Carpeta 2 no detecta pronombres por sí sola; requiere referencias explícitas aportadas por una capa previa. La integración de extremo a extremo debe probar también esa capa de entrada.


### 2026-11-29 — Adaptador de referencias descriptivas revisadas desde Carpeta 2

- **Auditoría upstream:** se inspeccionó `2/src/reviewed-descriptive-references.ts`. El productor `discoverReviewedDescriptiveReferences` vincula coincidencias literales normalizadas con etiquetas de perfiles de personajes aprobadas previamente. Puede devolver varias entidades para una misma etiqueta y conserva las menciones actuales como candidatas.
- **Implementación:** se añadió `3/src/narrative-descriptive-reference-adapter.ts`, que normaliza las referencias para consumidores narrativos de Carpeta 3 y conserva el ID de hallazgo, superficie, etiqueta normalizada, candidatos, estado y evidencia.
- **Procedencia histórica:** a diferencia de los adaptadores de menciones y pronombres, este contrato necesita los snapshots históricos de origen para verificar que cada `profileEvidence` realmente coincide con el texto que sustentó la aprobación. El adaptador exige snapshots del mismo proyecto y comprueba offsets UTF-16 y extractos literales.
- **Validación semántica:** verifica que `entityIds` coincida con candidatos, que las formas base/variantes mantengan metadatos de revisión y que el estado `ambiguous` corresponda a más de una identidad distinta. Nunca convierte una aprobación de perfil en confirmación automática de una mención posterior.
- **Pruebas:** 16 escenarios definidos en `3/tests/narrative-descriptive-reference-adapter.test.mjs`: candidato único, ambigüedad, parcialidad, evidencia actual/histórica, perfil aprobado, tipo de entidad, IDs, variantes, normalización, procedencia, límites y determinismo.
- **Documentación:** `3/docs/ADAPTADOR_REFERENCIAS_DESCRIPTIVAS_CARPETA_2.md`; exportación, estado, bitácora, plan y README actualizados.
- **Validación de ejecución:** aprobada en GitHub Actions #46345673756; typecheck, build y suite completa correctos.
- **Recuento final de paquete:** 588 pruebas aprobadas, 0 fallidas. El recuento anterior de 583 pruebas definidas se actualizó al incorporar las cinco pruebas del registro de capacidades.


### 2026-11-30 — Tres puentes de entrada y validación integral aprobada

- Se consolidó el mapa de responsabilidades: Carpeta 2 mantiene los adaptadores canónicos de documento/libro; Carpeta 3 consume el `DocumentSnapshot` compartido. Se retiró el adaptador canónico duplicado de Carpeta 3 y se documentó la decisión.
- Se completó el puente de menciones nominales desde `discoverEntityMentions`, preservando ambigüedad, procedencia, estado parcial y evidencia exacta.
- Se completó el puente de antecedentes pronominales desde `discoverPronounAntecedentCandidates`; conserva candidato único, ambigüedad y ausencia de antecedente sin confirmar correferencia.
- Se completó el puente de referencias descriptivas revisadas desde `discoverReviewedDescriptiveReferences`; verifica evidencia actual e histórica del mismo proyecto y mantiene las referencias como candidatas.
- Se amplió `literaryQualityAdapter.getCapabilities()` a 27 operaciones y `validateRequest()` rechaza operaciones desconocidas. Este catálogo no es un ejecutor ni dispara análisis automáticamente.
- Se actualizó `docs/MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md` y las instrucciones para evitar duplicación de responsabilidades y preservar la ejecución bajo solicitud explícita.
- GitHub Actions #46345673756 aprobó typecheck, build y suite completa: **588 pruebas, 588 aprobadas, 0 fallidas**.
- Commit validado: `d2cf864fe59ab5b9e15920d7144d4c528117efa8`.
- Pendiente: fixtures serializados reales de Carpeta 2, consumidores para referencias pronominales/descriptivas, contratos upstream de eventos semánticos y E2E multi-documento entre las tres carpetas.


### 2026-11-30 — CI final posterior a la revisión de los tres adaptadores

- **Commit validado:** `f2a3fa80c89949b3781c9fc842492fdd3b70457a`.
- **Ejecución:** [GitHub Actions #46345709802](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46345709802).
- **Typecheck:** aprobado.
- **Build:** aprobado (incluido en `npm test`).
- **Pruebas:** **588 aprobadas, 0 fallidas, 0 omitidas**.
- La ejecución incluye los adaptadores de menciones nominales, antecedentes pronominales y referencias descriptivas revisadas.
- Esta validación confirma el paquete local de Carpeta 3. No sustituye los fixtures de integración generados por Carpeta 2 ni las pruebas E2E de las tres carpetas.


### 2026-11-30 — Primer workflow E2E entre Carpetas 1, 2 y 3

- Se añadió `.github/workflows/areas-1-2-3-integration.yml`, que instala, typecheckea, construye y prueba cada paquete antes de lanzar los tests E2E.
- Se añadió `tests/integration/areas-1-2-3.entity-mentions.integration.test.mjs`: usa las funciones reales de Carpeta 1 para lectura/segmentación/modelo canónico, Carpeta 2 para adaptar el documento y descubrir menciones, y Carpeta 3 para adaptar y analizar recurrencia. Incluye caso ambiguo de homónimos.
- Ejecución #46346059172 bloqueada antes de las suites: Carpeta 1 no compila por sintaxis inválida en `1/src/canonical-book-model.ts` (TS1127/TS1160, líneas 113 y 434).
- No se modificó Carpeta 1 porque el trabajo de esta área está limitado a Carpeta 3. Se documenta el bloqueo para el responsable de Carpeta 1.
- El workflow de calidad aislado de Carpeta 3 sigue aprobando sus pruebas; no se declara completada la integración E2E.


### 2026-11-30 — Adaptador editorial pronominal y puertas E2E

- Se creó `narrative-pronoun-finding-adapter.ts`, que convierte solo referencias ambiguas o no resueltas a hallazgos editoriales `candidate/unreviewed`. Un único candidato se omite del listado de defectos. Diez pruebas y documentación.
- Se añadieron pruebas E2E reales para 2→3 (menciones/recurrencia y homónimos ambiguos) y 1→2→3 (lectura, segmentación, modelo canónico, menciones y recurrencia), junto con workflows separados.
- El error sintáctico inicial de Carpeta 1 fue corregido por su área propietaria. Las ejecuciones actuales llegan a Carpeta 2 y fallan durante su typecheck: TS1508/TS2345 en `built-in-handlers.ts`; TS2456/TS2345/TS18046/TS7006/TS2339/TS7022/TS2322 en `execution-runner.ts`.
- No se modificaron Carpetas 1 ni 2 desde Carpeta 3. Los tests E2E permanecen pendientes de ejecución hasta que Carpeta 2 compile.
- El paquete local de Carpeta 3 mantiene aprobación: #46346477808, **598 pruebas aprobadas, 0 fallidas**, typecheck y build correctos.


### 2026-11-30 — Diseño de evidencia relacionada entre documentos

- Se detectó que las referencias descriptivas combinan una mención del documento actual con evidencia de perfiles aprobados en documentos/revisiones históricos.
- Se evitó pasar evidencia histórica a `createEditorialFinding(snapshot, ...)`, ya que la fábrica local valida una sola revisión y no debe aceptar offsets ajenos.
- Se creó `docs/PROPUESTA_EVIDENCIA_MULTIDOCUMENTO_HALLAZGOS.md` con una propuesta aditiva `relatedEvidence`, resolución por documento/revisión exactos, límites y migración.
- La conversión a hallazgo común queda pendiente hasta acordar el contrato; el resultado tipado de Carpeta 2 se conserva sin pérdida de procedencia.


### 2026-11-30 — E2E de candidatos pronominales 2 → 3

- Se amplió la prueba de integración para ejecutar el productor real de antecedentes pronominales de Carpeta 2 con dos candidatos previos.
- Carpeta 3 adapta el resultado y genera un hallazgo de ambigüedad referencial `candidate/unreviewed`, conservando evidencia del pronombre y ambos antecedentes.
- La prueba quedó añadida a la puerta 2→3; todavía no puede ejecutarse porque el typecheck del paquete 2 falla antes de llegar al paso E2E.


### 2026-11-30 — E2E 2 → 3 aprobado pese a fallos unitarios upstream

- En la ejecución #46347154088, typecheck y build de Carpetas 2 y 3 finalizaron correctamente.
- El E2E real de Carpeta 2 → Carpeta 3 aprobó **8/8 pruebas**: recurrencia nominal, homónimos ambiguos, candidatos pronominales y perfiles descriptivos con evidencia histórica.
- Carpeta 3 aprobó su suite: **598/598**.
- La suite unitaria de Carpeta 2 quedó en 380/418, con 38 fallos. El workflow general se mantiene en failure por esos tests, aunque el paso E2E se ejecutó y aprobó.
- No se modificó código de Carpeta 2 desde esta área. La integración funcional 2→3 está verificada; la calidad completa del paquete 2 continúa pendiente.


### 2026-11-30 — Primer E2E completo 1 → 2 → 3 aprobado

- La ejecución #46347289582 superó typecheck y build de las Carpetas 1, 2 y 3.
- La suite de integración cruzada aprobó **14/14 pruebas**, incluyendo ingestión real de documento, adaptación canónica, menciones, recurrencia, ambigüedad, candidatos pronominales y referencias descriptivas con evidencia histórica.
- Suite unitaria Carpeta 1: 326/347 (21 fallos); Carpeta 2: 381/419 (38 fallos); Carpeta 3: 598/598 (0 fallos).
- El workflow general terminó en failure por los fallos unitarios upstream, no por el typecheck/build ni por el E2E.
- No se editaron Carpetas 1 ni 2 desde Carpeta 3. La integración funcional completa ya está demostrada; el cierre global depende de que cada área propietaria corrija sus propias pruebas.


### 2026-11-30 — Evidencia multi-documento y referencias descriptivas integradas

- Se elevó la taxonomía editorial a 1.1.0 con `relatedEvidence` y `createEditorialFindingAcrossSnapshots`; se preserva `sourceTimestamp` de aprobación.
- Se creó `narrative-descriptive-finding-adapter.ts`, que convierte referencias ambiguas en hallazgos candidatos y conserva separadas las evidencias actual e histórica. Los perfiles únicos no se marcan como defectos.
- Se añadieron pruebas de fábrica multi-snapshot y del adaptador. CI de Carpeta 3 aprobó **614/614**.
- El E2E 2→3 #46348204781 aprobó **8/8**, incluida la conversión descriptiva con dos perfiles históricos y `relatedEvidence`.
- Carpeta 2 reportó 397/421 pruebas aprobadas (24 fallidas); su typecheck/build y el E2E sí pasaron. No se modificó Carpeta 2 desde esta área.


### 2026-11-30 — Actualización final de la puerta E2E completa

- La ejecución #46348392582 aprobó typecheck y build de las tres áreas y **14/14 pruebas E2E**.
- El recorrido incluye el hallazgo de ambigüedad descriptiva con `relatedEvidence` y timestamps de aprobación de perfiles históricos.
- Suites unitarias: Carpeta 1 365/366 (1 fallo), Carpeta 2 397/421 (24 fallos), Carpeta 3 614/614 (0 fallos).
- El workflow sigue en failure por las 25 pruebas unitarias upstream; el E2E y el paquete local de Carpeta 3 están aprobados.


### 2026-11-30 — Aislamiento profundo en el despacho de operaciones

- **Objetivo:** impedir que handlers de operaciones literarias compartan o muten accidentalmente referencias anidadas pertenecientes al anfitrión.
- **Archivos:** `src/literary-operation-dispatcher.ts`, `tests/literary-operation-dispatcher.test.mjs`, `docs/AISLAMIENTO_DESPACHO_OPERACIONES.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md` y `BITACORA_DE_DESARROLLO.md`.
- **Implementación:** copia profunda y congelación de opciones JSON-like; rechazo de ciclos, objetos no simples y profundidad superior a 64 niveles. La entrada original no se congela ni se modifica.
- **Seguridad funcional:** el handler recibe únicamente la operación solicitada; los errores de forma se producen antes de su invocación.
- **Pruebas añadidas:** ocho casos de despacho exclusivo, aislamiento de mutaciones, congelación profunda, ciclos, instancias no simples, profundidad, ausencia de fallback y preservación de la entrada original.
- **Validación:** no ejecutada localmente en este entorno remoto. Typecheck, build y suite completa quedan pendientes del CI del commit; no se afirma que hayan pasado.
- **Límites:** no resuelve aún el presupuesto global ni la cancelación de operaciones; la profundidad es solo una defensa de estructura.
- **Continuación:** revisar el resultado de CI y, si queda verde, avanzar a contratos/fixtures narrativos upstream faltantes sin duplicar extracción de Carpetas 1 y 2.


### 2026-11-30 — Validación estricta de valores JSON en opciones

- **Objetivo:** cerrar casos límite donde el clonador previo aceptaba valores no JSON, accesores que podían ejecutar código durante la copia, propiedades invisibles o arreglos dispersos.
- **Implementación:** validación por descriptores de propiedad; solo null, boolean, string, números finitos, arreglos densos y objetos simples. Se rechazan undefined, funciones, símbolos, bigint, NaN/Infinity, Symbol keys, getters/setters, propiedades no enumerables, huecos y propiedades extra en arreglos.
- **Seguridad:** los getters no se ejecutan durante la validación; los errores ocurren antes de invocar el handler.
- **Pruebas añadidas:** seis casos para valores no JSON, números no finitos, arreglos dispersos, getters, propiedades Symbol/no enumerables y valores JSON válidos.
- **Validación:** pendiente de CI en el commit publicado; no se afirma resultado no observado.
- **Límite residual:** proxies pueden ejecutar traps en operaciones de reflexión; el contrato de entrada debe ser DTO JSON confiable y no objetos Proxy hostiles. La validación no sustituye un límite de tamaño total.


### 2026-11-30 — Dispatcher de operación única y endurecimiento JSON

- El dispatcher mantiene una lista única de 27 IDs y ejecuta exclusivamente el handler solicitado, sin fallback ni ejecución autónoma.
- La integración con `literaryQualityAdapter.getCapabilities()` y `validateRequest()` mantiene el catálogo sincronizado.
- Se incorporó aislamiento profundo de opciones y validación estricta de valores JSON: null, boolean, string, números finitos, arreglos densos y objetos simples.
- Se rechazan undefined, funciones, símbolos, bigint, NaN/Infinity, Symbol keys, getters/setters, propiedades no enumerables, arreglos dispersos, propiedades extra en arreglos, ciclos, instancias no simples y profundidad mayor a 64 niveles.
- Se añadieron seis pruebas para los casos límite de serialización. El commit `a0c50db6ec3e076c2db2b81988aed6b0f0bd42a6` publicó código, pruebas y documentación.
- **Validación:** el commit no tenía ejecuciones de workflow visibles al consultar GitHub Actions; typecheck/build y suite del nuevo snapshot quedan sin verificar.
- **Pendiente:** registro tipado por defecto de las 27 operaciones y límite total de tamaño/nodos para opciones.


### 2026-11-30 — Corrección de typecheck del clonador JSON

- CI #46349045165 detectó TS18048 en el acceso a descriptores de propiedades de objetos, debido a que TypeScript considera que una clave indexada puede no existir.
- Se añadió una guarda explícita para descriptor ausente antes de inspeccionar el descriptor de dato.
- Corrección publicada en `1fc17ac308d3ed1a5e37d0c3efd75c843682891e`.
- La ejecución previa no alcanzó build ni tests porque typecheck falló; la corrección requiere una nueva ejecución CI. No se declara validada todavía.


### 2026-11-30 — Validación aprobada del dispatcher JSON estricto

- **CI:** GitHub Actions #46349082398, commit `1fc17ac308d3ed1a5e37d0c3efd75c843682891e`.
- **Typecheck:** aprobado.
- **Build:** aprobado.
- **Pruebas:** **628 aprobadas, 0 fallidas, 0 omitidas**.
- La ejecución incluye las seis regresiones nuevas de validación JSON estricta, además de la suite completa de Carpeta 3.
- El fallo TS18048 del primer intento se corrigió mediante una guarda explícita de descriptor ausente.
- La documentación de esta validación se registra en este commit posterior; no se cambió el código validado en esta anotación.


### 2026-11-30 — Límites de recursos y registro completo de handlers

- Se añadieron techos para opciones: 20.000 nodos, 1 MiB UTF-8 contabilizado y profundidad 64.
- Se restringieron presupuestos de ejecución a 2.000.000 unidades de texto, 100.000 elementos y 300.000 ms, rechazando getters, claves desconocidas y valores fuera de rango.
- Se añadieron nueve pruebas para exceso de bytes/nodos, payload admitido, presupuestos máximos y fuera de rango, getters y registro de los 27 handlers.
- Se verificó por inspección que la fábrica de registro no ejecuta handlers al construir el registro.
- **Validación:** pendiente de CI para typecheck, build y suite completa.
- **Límite funcional:** los presupuestos son contratos transmitidos al handler; aún no existe cancelación ni enforcement temporal/memoria a nivel del despachador.


### 2026-11-30 — CI verde: límites de payload, presupuestos y registro

- **CI:** Carpeta 3 #46349310246.
- **Typecheck:** aprobado.
- **Build:** aprobado.
- **Pruebas:** **637 aprobadas, 0 fallidas, 0 omitidas**.
- Se verificaron los nuevos casos de payload superior a 1 MiB, más de 20.000 nodos, valores de presupuesto máximos y fuera de rango, getters, y registro completo de 27 operaciones.
- El registro completo es validado y congelado sin ejecutar handlers durante su construcción.
- **Límite residual:** el dispatcher transmite presupuestos pero no impone timeout/cancelación real, memoria ni concurrencia. El siguiente paso requiere diseñar un executor cooperativo separado.


### 2026-11-30 — Validación integral verde y puentes narrativos reales

- Se añadieron pruebas de integración reales para los recorridos de antecedentes pronominales y referencias descriptivas aprobadas, complementando el puente de menciones nominales.
- El flujo directo 2→3 ejecuta los productores `discoverPronounAntecedentCandidates` y `discoverReviewedDescriptiveReferences`, adapta los resultados y comprueba que los candidatos ambiguos no se conviertan en identidades confirmadas. Incluye además el adaptador de hallazgos editoriales para conservar evidencia histórica.
- El flujo 1→2→3 valida el modelo canónico de Área 1, los productores de Área 2 y los consumidores/adaptadores de Área 3.
- **CI 2→3:** [#46349113267](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113267): typecheck/build correctos; Área 2 421/421, Área 3 628/628 y E2E 8/8.
- **CI 1→2→3:** [#46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256): typecheck/build correctos; Área 1 386/386, Área 2 421/421, Área 3 628/628 y E2E 14/14.
- Se registró el arreglo TS18048 del clonador JSON del dispatcher: el descriptor se comprueba explícitamente antes de leer sus propiedades.
- La integración no confirma correferencia ni asociaciones descriptivas por proximidad: los candidatos y ambigüedades siguen sujetos a revisión.
- **Pendiente real:** el anfitrión debe conectar las firmas especializadas de los 27 IDs con el registro tipado por defecto; el dispatcher valida/ejecuta solo una operación pedida, pero no inventa ese wiring.


### 2026-11-30 — Validación segura de descriptores del registro

- Se endureció `createLiteraryOperationHandlerRegistry` para inspeccionar descriptores propios de datos en lugar de acceder a propiedades potencialmente accesoras.
- Rechaza getters/setters, claves Symbol, propiedades no enumerables y prototipos personalizados sin ejecutar código del objeto.
- Se añadieron dos pruebas adversariales, incluyendo confirmación de que un getter no se ejecuta.
- **Validación:** pendiente de CI del snapshot actualizado.


### 2026-11-30 — Corrección de tipado y CI final del registro seguro

- CI inicial #46349419547 detectó TS2532 en la lectura indexada de un descriptor; al fallar typecheck, build y pruebas quedaron omitidos.
- Se corrigió con una comprobación explícita de descriptor presente y handler función antes de copiarlo al registro.
- CI de confirmación #46349457961: typecheck aprobado, build aprobado, **639 pruebas aprobadas, 0 fallidas y 0 omitidas**.
- El conjunto incluye las nueve pruebas de límites/presupuestos y las dos pruebas nuevas del registro seguro.
- Se conserva la regla de que validar/crear el registro no ejecuta handlers; solo el despacho posterior de una solicitud válida invoca el handler solicitado.


### 2026-11-30 — Revalidación final tras guarda de descriptor del dispatcher

- Se corrigió TS2532 en el segundo recorrido del registro: cada descriptor se comprueba como existente antes de acceder a `descriptor.value`.
- **CI Área 3:** [#46349473364](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473364), typecheck/build y **639/639** pruebas aprobadas.
- **CI 2→3:** [#46349473375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473375), typecheck/build, Área 2 421/421, Área 3 639/639 y E2E 8/8 aprobados.
- **CI 1→2→3:** [#46349473483](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473483), typecheck/build, Área 1 390/390, Área 2 421/421, Área 3 639/639 y E2E 14/14 aprobados.
- La revalidación completa confirma el paquete de las tres carpetas en este snapshot. El registro tipado por defecto del anfitrión para las 27 operaciones sigue siendo el siguiente trabajo de integración.


### 2026-11-30 — Ejecutor explícito, cancelación y límites de ejecución

- Se incorporó `src/literary-operation-executor.ts` y se exportó desde `src/index.ts`.
- El ejecutor valida/copía/congela la solicitud, invoca solo el handler de la operación pedida y entrega contexto cooperativo con deadline y cancelación.
- Se añadieron límites configurables de concurrencia y cola, rechazo por cola llena, timeout, cancelación previa a inicio, resultado parcial con advertencias/omisiones y sobre de resultado uniforme.
- `createLiteraryOperationHandlerRegistry` exige los 27 IDs conocidos y rechaza handlers ausentes, claves desconocidas y descriptores inseguros.
- Se definieron 9 pruebas en `tests/literary-operation-executor.test.mjs` y la especificación `docs/EJECUTOR_OPERACIONES_LITERARIAS.md`.
- **CI completo:** [#46349815083](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349815083): Área 1 390/390, Área 2 421/421, Área 3 648/648, E2E 1→2→3 14/14.
- **CI 2→3:** [#46349815087](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349815087): suites 2/3 y E2E 8/8.
- **Límite sin ocultar:** aún no existe un registro de producción conectado a los 27 handlers ni un resolvedor host de snapshots por `documentIds`; el executor genérico está implementado, pero no equivale a que todas las operaciones estén ya cableadas en la aplicación.



### 2026-11-30 — Ejecutor cooperativo: endurecimiento y validación de 650 pruebas

- Se revisó la semántica de timeout/cancelación: una promesa JavaScript no puede detenerse forzosamente desde fuera.
- Se corrigió el control de concurrencia para que el cupo no se libere mientras un handler no cooperativo continúa ejecutándose. El resultado timeout/cancelled puede notificarse al llamador, pero el cupo queda reservado hasta que la promesa original finalice.
- Se añadieron pruebas de regresión para la retención del cupo y el mapeo de excepciones del handler.
- Se documentaron límites reales: no hay terminación forzosa, límite de heap, retry automático, persistencia, prioridades ni DAG. Los presupuestos de texto/elementos deben aplicarse dentro de cada handler.
- Se consolidó la documentación en `docs/EJECUTOR_OPERACIONES_LITERARIAS.md`; se eliminó el documento duplicado creado durante el diseño.
- Se actualizó el inventario maestro: ORQ-003 y ORQ-006 quedan en estado parcial, no completos.
- **CI Área 3:** [#46349933999](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349933999): typecheck y build aprobados; **650/650 pruebas aprobadas, 0 fallidas, 0 omitidas**.
- **Pendiente:** registro de producción con 27 handlers, resolvedor host de snapshots, presupuesto de memoria, prioridades, retries idempotentes, recuperación y planificación DAG.


### 2026-11-30 — Revalidación del executor con suite ampliada

- El executor explícito fue ampliado con la regresión de tareas no cooperativas: al vencer el timeout, no libera el cupo de concurrencia hasta que el handler realmente termina.
- [CI completo #46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099): Área 1 391/391, Área 2 421/421, Área 3 **650/650**, E2E 1→2→3 14/14; typecheck/build aprobados.
- [CI 2→3 #46350028106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028106): suites 2/3 y E2E 8/8 aprobados.
- Total validado en el workflow completo: 1.462 pruebas unitarias y 14 E2E, sin fallos.


### 2026-11-30 — Cancelación activa cooperativa: regresión adicional

- Se añadió un caso donde el handler registra un listener de cancelación, libera su trabajo al recibirla y el executor recupera el cupo de concurrencia.
- CI anterior #46349933999: 650/650; tras esta prueba adicional, CI #46350110456: typecheck/build aprobados y **651/651 pruebas aprobadas**, 0 fallidas, 0 omitidas.
- La prueba complementa el caso no cooperativo: ese handler conserva el cupo mientras siga pendiente, evitando superar la concurrencia configurada.


### Último CI completo con cancelación activa — 2026-11-30

- [CI 1→2→3 #46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): Área 1 391/391, Área 2 421/421, Área 3 651/651, E2E 14/14; typecheck/build aprobados.
- [CI 2→3 #46350191704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191704): suites 2/3 y E2E 8/8 aprobados.
- Snapshot global: 1.463 pruebas unitarias y 14 E2E, sin fallos.



### 2026-11-30 — Adaptador editorial de interacciones personaje-conflicto

- Se incorporó el puente `character-conflict-interaction-finding-adapter`, sin duplicar la auditoría de interacciones ni la extracción narrativa upstream.
- Siete clases de señal se traducen a diagnósticos candidatos: participante sin interacción individual, actor fuera de participantes, referencia a evento desconocido, intervención posterior a resolución, evento sin intervención, cambio de relación sin ID y efecto no explícito.
- Se preservan evidencia, conflicto, timeline, IDs y personajes; la fábrica editorial vuelve a validar el snapshot.
- Nueve pruebas cubren correspondencias, evidencia, IDs, ambigüedad semántica, datos inválidos, límites y determinismo.
- CI Área 3 #46350359659: typecheck/build y **660/660 pruebas aprobadas**.
- CI 2→3 #46350359722: typecheck/build de ambas áreas aprobados; Área 2 419/421 (2 fallos), Área 3 660/660 y E2E real 2→3 8/8 aprobados. No se modificó Área 2, conforme a la propiedad exclusiva.



### 2026-11-30 — Adaptador editorial de acciones de personajes

- Se incorporó `character-action-finding-adapter` para convertir las señales de relación acción-motivación y vínculos de consecuencia ya anotados en hallazgos editoriales.
- Cuatro motivos de revisión mapeados a categorías de continuidad, trama, causalidad e información faltante. Abandono de motivación se mantiene informativo y no se trata como cabo suelto confirmado.
- Nueve pruebas cubren correspondencias, preservación de procedencia/evidencia, entradas inválidas, límites, snapshot, exclusión de candidatos de coherencia global y congelación.
- CI Área 3 #46350570805: typecheck/build aprobados; **669/669 pruebas aprobadas**.
- CI 2→3 #46350570665: E2E real **8/8** aprobado y suite Área 3 verde; Área 2 continúa en 419/421 por dos fallos unitarios propios.


### 2026-11-30 — Integración editorial de acciones y snapshot global verde

- Se incorporó el adaptador editorial de acciones de personajes: convierte señales de acción/motivación y consecuencias ya anotadas en hallazgos de revisión, sin inferir causalidad ni intención.
- Se conserva evidencia exacta y estado candidate/unreviewed; no se promueven señales a hechos confirmados.
- **CI completo #46350594161:** Área 1 398/398, Área 2 434/434, Área 3 669/669 y E2E 1→2→3 14/14; typecheck/build aprobados.
- **CI 2→3 #46350594173:** suites 2/3 y E2E 8/8 aprobados.
- El snapshot anterior que mostraba 2 fallos de Área 2 fue superado; el snapshot vigente no tiene fallos unitarios.



### 2026-11-30 — Adaptador editorial de conocimiento de personajes

- Se incorporó `character-knowledge-finding-adapter` para traducir las señales de progresión epistemológica a hallazgos editoriales sin volver a inferir conocimiento.
- Se mapearon seis razones: uso previo a adquisición, uso de rumor/sospecha/engaño, estado epistemológico desconocido y corrección del conocimiento.
- La evidencia relacionada se incorpora y valida contra el snapshot exacto; todas las salidas permanecen candidate/unreviewed.
- Nueve pruebas cubren correspondencias, semántica epistemológica, evidencia relacionada, límites, entradas inválidas, exclusión de coherencia global e inmutabilidad.
- CI Área 3 #46350731238: typecheck/build aprobados; **678/678 pruebas aprobadas**.
- CI 2→3 #46350731324: Área 3 678/678 y E2E 8/8 aprobados; Área 2 425/431 (6 fallos unitarios de su área propietaria).



### 2026-11-30 — Adaptador editorial de motivaciones de personajes

- Se añadió `character-motivation-finding-adapter`, puente de las transiciones de motivación ya anotadas a hallazgos editoriales.
- Cinco razones mapeadas; ambas evidencias y fases se preservan. Abandono/cumplimiento no se presentan como defectos confirmados.
- Nueve pruebas cubren mapeos, evidencia, IDs, límites, entradas malformadas, exclusión de coherencia global y determinismo.
- CI Área 3 #46350881518: typecheck/build aprobados; **687/687 pruebas aprobadas**, 0 fallidas y 0 omitidas.
- La ejecución de integración 2→3 #46350881792 aún estaba activa al registrar esta entrada; pendiente verificar su conclusión.



- Revisión posterior de CI #46350881792: typecheck/build 2/3 aprobados, Área 3 687/687 y E2E 2→3 8/8 aprobados; Área 2 425/431 (6 fallos unitarios de su área propietaria).


### 2026-11-30 — Adaptador editorial de memoria de personajes

- Se incorporó `character-memory-finding-adapter` para convertir las cinco señales de memoria ya anotadas a hallazgos editoriales candidatos.
- Conserva personaje, recuerdo, línea temporal, eventos, origen y evidencia principal/relacionada. Referencias incompletas se omiten con contador.
- No se determina verdad, exactitud del recuerdo, intención ni quién tiene razón; no se modifica el manuscrito.
- Nueve pruebas nuevas cubren mapeos, categorías, procedencia, evidencia, entradas inválidas, límites, snapshot, exclusión de coherencia global y determinismo.
- CI Área 3 #46351284128: typecheck/build y **696/696 pruebas** aprobadas.
- CI 2→3 #46351300060: Área 2 444/444, Área 3 696/696, E2E 8/8; aprobado.
- CI integral #46351286474: Área 1 405/405, Área 2 444/444, Área 3 696/696, E2E 14/14; aprobado.


### 2026-11-30 — Adaptador editorial de diálogo de personajes

- Se incorporó `character-dialogue-finding-adapter` para convertir las cuatro señales del auditor de intercambio conversacional.
- Preserva IDs, hablante, destinatario, información y evidencia. Los enlaces a preguntas fuera del lote se conservan como referencias sin inventar texto.
- Nueve pruebas cubren correspondencias, categorías, evidencia doble, referencias incompletas, límites, entradas malformadas, revisión de snapshot y exclusión de coherencia global.
- CI Área 3 #46351545998: typecheck/build y **706/706 pruebas** aprobadas.
- CI 2→3 #46351545984: Área 2 444/444, Área 3 706/706 y E2E 8/8; aprobado.
- CI integral #46351546132 aún estaba en ejecución al escribir esta entrada.


- Cierre de CI integral #46351546132: typecheck/build 1/2/3 aprobados; Área 1 405/405, Área 2 444/444, Área 3 706/706 y E2E 14/14. Sin fallos ni omitidas.


### 2026-11-30 — Adaptadores editoriales de calidad de diálogo y flujo conversacional

- Se incorporó `dialogue-quality-finding-adapter` para repetición exacta, monólogo largo y pregunta sin respuesta enlazada dentro de la escena. Se omite posible similitud de voz al carecer de evidencia localizada en el contrato de origen.
- Se incorporó `conversation-flow-finding-adapter` para repetición de información conocida, concentración expositiva, cambios de tema sin marcar y funciones repetitivas.
- Se añadieron nueve pruebas por adaptador. Todas las salidas siguen candidate/unreviewed y no modifican el manuscrito.
- CI Área 3 #46352005507: typecheck/build y **725/725 pruebas** aprobadas.
- CI 2→3 #46352005542: Área 2 446/446, Área 3 725/725, E2E 8/8; aprobado.
- CI integral #46352005514: Área 1 407/407, Área 2 446/446, Área 3 725/725, E2E 14/14; aprobado.


## 2026-11-30 — Adaptador editorial de lagunas de contexto narrativo

**Objetivo.** Conectar la auditoría existente de dependencias de contexto con la taxonomía editorial sin volver a descubrir información ni convertir una clasificación de origen en un veredicto.

**Archivos.** Añadidos `src/narrative-context-gap-finding-adapter.ts`, `tests/narrative-context-gap-finding-adapter.test.mjs` y `docs/ADAPTADOR_HALLAZGOS_LAGUNAS_CONTEXTO.md`; actualizado `src/index.ts` para exportar la API. Se actualizan también README, estado y plan.

**Decisiones.** Se convierten tres razones de la auditoría: `required-context-marked-missing`, `context-introduced-after-dependent-passage` y `context-intentionally-withheld`. La retención intencional recibe severidad `info`, no se presenta como defecto confirmado. Cada hallazgo permanece `candidate/unreviewed`. Se conserva evidencia del pasaje dependiente y evidencia de presentación posterior si existe. La fábrica editorial verifica identidad, revisión, offsets UTF-16 y texto literal.

**Límites.** El adaptador no infiere qué necesita saber el lector, no juzga misterios, no prueba ausencia en el libro completo y no modifica el manuscrito. Máximo 10.000 señales; entradas malformadas/desconocidas se omiten. Once pruebas específicas fueron añadidas, pero su ejecución en CI y el typecheck/build del snapshot deben confirmarse antes de declarar validación.

**Commits.** Implementación `2af3662`; pruebas `8093c31`; exportación `8a38177`; documentación técnica `33e608c`; endurecimiento de validación `0f3d9c5`. La documentación operativa se registra en commits separados posteriores.


**Validación CI.** Workflow Área 3 #46352571416 sobre commit `d4b1a26621caadbfd836cd6c2f73b350a3fa288d`: `tsc --noEmit`, build TypeScript y suite Node aprobados; **736/736 pruebas**, 0 fallidas y 0 omitidas. La ejecución 2→3 #46352571354 y la integral #46352571352 estaban en curso al registrar esta actualización; no se atribuye todavía validación cruzada.


**Validación cruzada completada.** Sobre el mismo snapshot `d4b1a26621caadbfd836cd6c2f73b350a3fa288d`: CI 2→3 #46352571354 aprobó Área 2 **446/446**, Área 3 **736/736** y E2E **8/8**; CI integral #46352571352 aprobó Área 1 **410/410**, Área 2 **446/446**, Área 3 **736/736** y E2E **14/14**, además de typecheck/build de las tres áreas. No hubo pruebas fallidas ni omitidas. La validación cruzada confirma que los cambios de Carpeta 3 no rompieron los contratos probados; no significa que el registro de 27 handlers del anfitrión esté integrado.


## 2026-11-30 — Adaptador editorial de exposición narrativa

**Objetivo.** Aprovechar las señales de exposición ya calculadas sin confundir métricas de distribución con problemas literarios.

**Archivos.** Añadidos `src/narrative-exposition-finding-adapter.ts`, `tests/narrative-exposition-finding-adapter.test.mjs` y `docs/ADAPTADOR_HALLAZGOS_EXPOSICION_NARRATIVA.md`; actualizado `src/index.ts` y los documentos operativos.

**Decisión principal.** Solo se convierte `information-repeated-across-narration-and-dialogue` en candidato `style/repetition` con severidad `info`. Se conservan evidencias de ambos modos, IDs de bloques, escena e información. Los indicadores `narration-dominates-scene` y `dialogue-dominates-scene` se omiten: las proporciones no demuestran exceso, mala exposición ni defecto estético.

**Límites y pruebas.** Diez pruebas cubren conversión, evidencia, abstención, entradas malformadas, revisión incorrecta, límites, determinismo y conexión con la auditoría. El manuscrito permanece inalterado y todos los resultados requieren revisión humana. CI aún pendiente al registrar esta entrada.


**Validación CI y corrección de prueba.** El primer workflow Área 3 #46352850995 detectó una sola aserción incorrecta: el test esperaba los IDs de bloque en orden de entrada, mientras el adaptador los normaliza alfabéticamente. Se corrigió la expectativa en `3/tests/narrative-exposition-finding-adapter.test.mjs`; no fue un fallo de implementación. Sobre el snapshot corregido `0aa6beba1c7b2e22f6c5e5fe7aba2554a36b4c25`, CI Área 3 #46352895157 aprobó typecheck/build y **746/746** pruebas; CI 2→3 #46352895182 aprobó Área 2 **446/446**, Área 3 **746/746** y E2E **8/8**; CI integral #46352895168 aprobó Área 1 **410/410**, Área 2 **446/446**, Área 3 **746/746** y E2E **14/14**, con typecheck/build de las tres áreas aprobados. Cero pruebas fallidas u omitidas en las ejecuciones finales.


### 2026-11-30 — Adaptador editorial de ritmo narrativo

- **Objetivo:** hacer consumibles por la taxonomía editorial las señales del auditor de ritmo ya existente, sin convertir métricas descriptivas en reglas normativas.
- **Problema detectado:** `auditNarrativeRhythm` ya informa cambios de tensión entre escenas, escenas largas con tensión anotada alta y picos sin liberación posterior, pero esas señales no tenían adaptador editorial exportado.
- **Decisión técnica:** las tres señales se convierten en `style/rhythm` con severidad `info`; todas permanecen `candidate/unreviewed`. No se infiere que una escena sea lenta, excesiva o incorrecta ni se impone una curva de tensión universal.
- **Archivos creados/modificados:** `src/narrative-rhythm-finding-adapter.ts`, `tests/narrative-rhythm-finding-adapter.test.mjs`, `docs/ADAPTADOR_HALLAZGOS_RITMO_NARRATIVO.md`, `src/index.ts`, `README.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`.
- **Implementación:** conserva IDs de escenas y beats, métricas y evidencias; la fábrica editorial verifica snapshot, revisión, offsets UTF-16 y extractos. Señales desconocidas/incompletas y métricas fuera de 0..10 se omiten. Máximo 10.000 señales.
- **Pruebas añadidas:** diez pruebas cubren las tres razones, conservación de metadatos/evidencia, abstención, evidencia de otra revisión, validación, límites, determinismo, inmutabilidad y conexión con el auditor fuente.
- **Comandos/resultados:** el código y las pruebas se publicaron en GitHub; la CI de typecheck/build/tests del snapshot todavía está pendiente y no se declara superada.
- **Límites:** las anotaciones de escena, beat, tensión y función pertenecen a la fuente; los hallazgos solo solicitan revisión humana y no alteran el manuscrito.
- **Compatibilidad:** contrato común 1.0.0 sin cambios; nuevo adaptador exportado en la entrada pública de Carpeta 3.


- **Validación CI completada:** snapshot `a40ec7add8772aa91d42141337b7104994d3d202`. CI Área 3 #46353301945 aprobó typecheck/build y **756/756** pruebas (0 fallidas, 0 omitidas). CI 2→3 #46353301876 aprobó Área 2 **446/446**, Área 3 **756/756** y E2E **8/8**. CI integral #46353301910 aprobó Área 1 **416/416**, Área 2 **446/446**, Área 3 **756/756** y E2E **14/14**, además de typecheck/build de las tres áreas. El cambio no altera el contrato común 1.0.0.


## 2026-11-30 — Adaptador editorial de agencia narrativa de personajes

**Objetivo.** Exponer las señales ya producidas por `auditCharacterNarrativeAgency` en la taxonomía editorial de Carpeta 3 sin duplicar el análisis de eventos ni convertir etiquetas narrativas en veredictos.

**Archivos.** Añadidos `src/character-narrative-agency-finding-adapter.ts`, `tests/character-narrative-agency-finding-adapter.test.mjs` y `docs/ADAPTADOR_HALLAZGOS_AGENCIA_NARRATIVA_PERSONAJES.md`; actualizado `src/index.ts` y los documentos operativos.

**Correspondencias.** Se convierten cuatro razones: expectativa de agencia no observada, acciones sin impacto explícito anotado, consecuencia sin acción previa registrada y personaje protagonista/antagonista sin decisión o iniciativa. Todas son hallazgos `plot` de severidad `info`, estado `candidate/unreviewed`; la señal de consecuencia usa categoría `causality`, las restantes `plot-coherence`.

**Criterios de abstención.** No se deduce que un personaje sea irrelevante, pasivo o esté mal escrito. La agencia puede ser colectiva, indirecta o intencionalmente restringida; las anotaciones de impacto no prueban causalidad. Se conservan personaje, rol, línea temporal, IDs de eventos y evidencia exacta; la fábrica valida el snapshot. Señales desconocidas, incompletas o con cantidades de IDs/evidencias desparejadas se omiten.

**Pruebas.** Once pruebas para las cuatro correspondencias, metadatos, evidencia, entradas malformadas, revisión incorrecta, límite de 10.000, determinismo, congelación y conexión con el auditor fuente. CI del snapshot todavía pendiente al registrar esta entrada; no se declara typecheck/build/tests aprobados.


**Validación CI completada.** El workflow Área 3 #46353705704 sobre HEAD `eb5e718f555f4e3dcfb3ee344eac1b635ded20cb` aprobó typecheck/build y **767/767 pruebas**, 0 fallidas y 0 omitidas. La integración 2→3 #46353699016 aprobó Área 2 **446/446**, Área 3 **767/767** y E2E **8/8**. La CI integral #46353699018 sobre el snapshot de código `3f860ff6980b4349e281e5b3232a5282feb10359` aprobó Área 1 **416/416**, Área 2 **446/446**, Área 3 **767/767** y E2E **14/14**, además de typecheck/build de las tres áreas. El cambio posterior de bitácora no modificó código ni pruebas.


## 2026-11-30 — Adaptador editorial de objetivos, decisiones y consecuencias

**Objetivo.** Convertir las señales del cruce de objetivos, decisiones y consecuencias en hallazgos de la taxonomía editorial, sin duplicar el auditor ni afirmar causalidad o intención.

**Archivos.** Añadidos `src/character-goal-decision-finding-adapter.ts`, `tests/character-goal-decision-finding-adapter.test.mjs` y `docs/ADAPTADOR_HALLAZGOS_OBJETIVOS_DECISIONES_CONSECUENCIAS.md`; actualizado `src/index.ts` y los documentos operativos.

**Correspondencias.** Se adaptan las nueve razones del productor: conflicto entre decisión y objetivo, abandono de objetivo, decisión sin consecuencia esperada, consecuencia sin decisión, enlace a otro personaje, objetivo cumplido sin resultado, resultado esperado no observado, orden temporal inconsistente y enlace no resuelto. Todos los hallazgos son `candidate/unreviewed` y severidad `info`, con categorías de continuidad, causalidad, cabos abiertos o información faltante según el tipo de señal.

**Decisiones de diseño.** Se eligió severidad informativa para todas las señales: decisiones contradictorias o abandonos pueden ser evolución deliberada, y los enlaces anotados no prueban causalidad. Se preservan personaje, línea temporal, IDs de los elementos y evidencia. Se omiten razones desconocidas, señales incompletas y listas de IDs/evidencia desparejadas. La validación de snapshot corresponde a `createEditorialFinding`.

**Pruebas.** Once pruebas cubren las nueve razones, categorías, metadatos/evidencia, abstención, revisión de snapshot, validación de entrada, límite de 10.000, determinismo, inmutabilidad y conexión con el auditor fuente. CI aún pendiente al registrar esta entrada.


**Validación CI completada.** CI Área 3 #46353981354, sobre el snapshot con ambos adaptadores, aprobó typecheck/build y **778/778 pruebas**, 0 fallidas y 0 omitidas. CI 2→3 #46353976321 aprobó Área 2 **446/446**, Área 3 **778/778** y E2E **8/8**. CI integral #46353946426 sobre snapshot `1fa3d467feda8ad703b135ff1c3d85f7dc653953` aprobó Área 1 **416/416**, Área 2 **446/446**, Área 3 **778/778** y E2E **14/14**, además de typecheck/build de las tres áreas. La ejecución posterior de Carpeta 3 #46353981354 cubre el código y pruebas actuales; las actualizaciones documentales no modificaron la implementación.


## Nota de CI concurrente — 2026-11-30

Tras la validación integral satisfactoria del snapshot de código `1fa3d467feda8ad703b135ff1c3d85f7dc653953` (#46353946426), se ejecutó CI sobre commits posteriores de documentación. Carpeta 3 #46354090347 volvió a aprobar typecheck/build y **778/778** pruebas; 2→3 #46354090346 aprobó Área 2 **446/446**, Área 3 **778/778** y E2E **8/8**. La CI integral #46354090362 falló antes de iniciar las suites, durante typecheck/build de Carpeta 1, con seis errores TS2339 en `1/src/text-document-stream-reader.ts` (líneas 1011, 1018, 1031, 1045, 1069 y 1075): `aborted` no existe en el tipo inferido `{}`. La repetición #46354095807 mostró el mismo fallo. No se toca esa ruta porque está fuera de Carpeta 3; el fallo queda registrado como bloqueo concurrente externo y no se atribuye a estos adaptadores. Se requiere corrección del área propietaria y nueva CI integral sobre HEAD.


## 2026-11-30 — Adaptador editorial de cronología narrativa

**Objetivo.** Completar el puente editorial de `auditNarrativeTimeline`, que produce inversiones entre el orden de aparición de pasajes y el orden temporal anotado por la fuente. La señal es útil para revisión de continuidad, pero puede representar una estructura no lineal intencional.

**Archivos creados/modificados.**
- `src/narrative-timeline-finding-adapter.ts`: adaptador nuevo.
- `tests/narrative-timeline-finding-adapter.test.mjs`: diez pruebas nuevas.
- `docs/ADAPTADOR_HALLAZGOS_CRONOLOGIA_NARRATIVA.md`: contrato, correspondencia, límites y pruebas.
- `src/index.ts`: exportación pública.
- `README.md`, `ESTADO_Y_PROGRESO.md` y `PLAN_DE_TRABAJO.md`: documentación operativa.

**Diseño e implementación.** La señal `orderInversions[]` se convierte en `continuity/temporal-continuity`, severidad `info`, estado `candidate` y revisión `unreviewed`. Se preservan `timelineId`, las dos identidades de afirmación, ambos valores de `chronologyOrder` y las dos evidencias. La fábrica `createEditorialFinding` valida la evidencia literal contra el snapshot exacto.

**Decisiones de abstención.** Se omiten entradas malformadas, inversiones sin dos afirmaciones distintas o sin inversión estricta. La auditoría upstream ya excluye eventos ambiguos y cronologías independientes. No se transforma la señal en contradicción, salto defectuoso ni error confirmado: flashbacks, anticipaciones, recuerdos, montajes y revelaciones pueden justificarla.

**Pruebas.** Diez pruebas cubren conversión, metadatos, categoría/severidad, estado no confirmado, abstención, evidencia de otra revisión, validación de forma, presupuesto de 10.000, determinismo, congelación, no mutación y conexión con `auditNarrativeTimeline`.

**Validación.** Pendiente de CI en el snapshot con el nuevo adaptador. El último snapshot anterior validado tenía 778/778 pruebas; no se presenta esa cifra como resultado de este cambio. Typecheck/build/tests y CI 2→3 deberán confirmarse antes de marcar esta entrega como validada.

**Commits de implementación y documentación:** `f7faf87874f47d51f2cb5e8faae2adfdc1612f19` (módulo), `c055cdcc277ab34a909b174f8b0a776d874c0b44` (pruebas), `fedcd353595b8aed73d7f0a62aab1d2218afe24b` (documentación técnica), `58e7615e7462cf7e4e4dac8386b96192e51f71b9` (endurecimiento de validación) y `a253ea7663bbd3d1a58de57c527bb06590df133a` (exportación pública).


## 2026-11-30 — Fixtures JSON desde productores reales de Carpeta 2

**Objetivo.** Cerrar la tarea prioritaria de probar los tres puentes de entrada con DTOs serializables producidos por Carpeta 2, evitando que las pruebas dependan de referencias en memoria o prototipos compartidos.

**Implementación.** Se modificó `tests/integration/areas-2-3.entity-mentions.integration.test.mjs` para que las salidas reales de `discoverEntityMentions`, `discoverPronounAntecedentCandidates` y `discoverReviewedDescriptiveReferences` crucen una frontera `JSON.stringify/JSON.parse` antes de ser consumidas por Carpeta 3. El helper `serializedArea2Fixture` comprueba que el resultado es un DTO JSON y que una segunda ronda de serialización conserva la misma representación.

**Cobertura preservada.**
- Menciones repetidas, recurrencia y homónimos ambiguos.
- Candidatos pronominales ambiguos que siguen `not-confirmed` y solo generan candidatos editoriales `unreviewed`.
- Referencias descriptivas ambiguas basadas en perfiles aprobados, con la evidencia actual y dos fuentes históricas separadas por documento.
- Rechazo de un extracto de evidencia manipulado tras la serialización.

**Decisiones.** Las fixtures se generan durante la prueba desde los productores reales de Carpeta 2, en lugar de mantener JSON copiado manualmente que pueda divergir de la versión del productor. No se modifica el contrato 1.0.0 ni se importa código fuente cruzado: se utilizan los paquetes compilados `2/dist` y `3/dist`.

**Límite.** Los snapshots de texto siguen siendo fixtures locales de la prueba; esta tanda no demuestra todavía la ruta de ingesta real desde archivos de Carpeta 1. Tampoco se marca la CI como aprobada: el nuevo commit debe validarse por los workflows 2→3 y Carpeta 3.

**Commit de pruebas:** `b6987e50e47fc81ead8423e9a3c534a6a33db213` (frontera JSON) y `f8d72aba8827e85fe5e64f484ff60059b895e64f` (rechazo de evidencia manipulada).


### 2026-11-30 — Frontera de snapshots del anfitrión
- **Objetivo:** definir cómo recibe Carpeta 3 los documentos seleccionados en una solicitud explícita sin duplicar la ingesta de Carpeta 1.
- **Problema detectado:** el dispatcher valida IDs y operación, pero el paquete aún no tenía contrato ejecutable para resolver esos IDs a snapshots inmutables.
- **Decisión técnica:** añadir un proveedor host-neutral que recibe `projectId` y la lista exacta de `documentIds`; validar el conjunto y devolver copias congeladas en el orden pedido.
- **Archivos creados/modificados (solo esta carpeta):** `3/src/literary-document-resolver.ts`, `3/src/index.ts`, `3/tests/literary-document-resolver.test.mjs`, `3/PLAN_DE_TRABAJO.md`, `3/ESTADO_Y_PROGRESO.md`, `3/docs/EJECUTOR_OPERACIONES_LITERARIAS.md`.
- **Implementación realizada:** verificación de proyecto, ID, revisión, idioma del contrato local, texto y formato; rechazo de documentos ausentes, extra o duplicados; copia inmutable sin congelar objetos del proveedor; preservación literal del manuscrito.
- **Pruebas añadidas:** ocho pruebas de contrato; se publicaron, pero no se ejecutaron en esta sesión.
- **Comandos ejecutados:** ninguno; la edición se realizó mediante GitHub API y no hubo checkout Node local.
- **Resultados reales:** commits publicados; typecheck, build, tests y CI de este snapshot quedan pendientes de confirmación.
- **Límites, riesgos y tareas pendientes:** el contrato local de idioma sigue limitado a `es/pt/en/und`; requiere alineación con el catálogo de 30 idiomas. Este módulo no ingiere archivos ni produce conocimiento narrativo. Siguiente paso: contexto común de handlers y contratos de auditoría.
- **Compatibilidad del contrato:** reutiliza `DocumentSnapshot` y `OperationRequest` locales, sin alterar el contrato compartido.
- **Commit:** implementación `7ae2c3878592dedba7675be9d84aae4a2599120e`; pruebas `d6fe1732bdc0f52e63845db3049a228e068e2f21`; exportación y documentación se registran en commits siguientes.


### 2026-11-30 — Contexto común de handlers
- **Objetivo:** definir una sola estructura de entrada para los analizadores sin trasladar a Carpeta 3 la ingesta de Carpeta 1 ni el canon de Carpeta 2.
- **Problema detectado:** executor, snapshots y datos narrativos existían como piezas separadas; los handlers carecían de un tipo común que las reuniera con controles de ejecución.
- **Decisión técnica:** crear `LiteraryHandlerContext` con deadline/cancelación, `projectId`, snapshots y sobre narrativo opcional versionado de Carpeta 2.
- **Archivos creados/modificados (solo esta carpeta):** `3/src/literary-handler-context.ts`, `3/src/index.ts`, `3/tests/literary-handler-context.test.mjs`, `3/PLAN_DE_TRABAJO.md`, `3/ESTADO_Y_PROGRESO.md`, `3/docs/EJECUTOR_OPERACIONES_LITERARIAS.md`.
- **Implementación realizada:** validación de identidad de proyecto y documentos, verificación de referencias narrativas, copia inmutable de snapshots y clonación profunda/validación JSON del payload narrativo.
- **Pruebas añadidas:** nueve pruebas; publicadas pero no ejecutadas en esta sesión.
- **Comandos ejecutados:** ninguno; operaciones remotas sobre GitHub, sin checkout Node.
- **Resultados reales:** commits publicados; typecheck/build/tests y CI de este snapshot pendientes de confirmación.
- **Límites y riesgos:** el contexto está definido y probado por contrato, pero aún no está inyectado automáticamente por el executor. El payload de Carpeta 2 debe llegar ya como DTO serializado a través del puente oficial. El tipo de idioma sigue limitado a cuatro códigos hasta localizar el catálogo oficial de 30.
- **Compatibilidad del contrato:** nuevo tipo auxiliar; no altera el contrato compartido 1.0.0 ni la propiedad de datos de las carpetas 1 y 2.
- **Commits:** `c4aaf255`, `a4f8fae6`, `168c4392`, `a46bd3d7`, `2c125b37`, `194b86d6`, `12cd03c1`; exportación y documentación se registran en commits siguientes.


### 2026-11-30 — Orquestación de snapshots y contexto desde el executor
- **Objetivo:** cerrar el recorrido desde una solicitud explícita hasta el handler con documentos y datos narrativos seguros.
- **Cambio:** `LiteraryExecuteOptions` incorpora proveedor de snapshots y proveedor narrativo opcional. La cola conserva estas dependencias por solicitud. Durante la ejecución, el executor resuelve documentos, consulta Carpeta 2 solo si se configuró el puente, construye el contexto común y llama al único handler seleccionado.
- **Seguridad:** resolución y preparación ocurren dentro del plazo/flujo de cancelación; ante error de proveedor o validación no se invoca el handler. El executor conserva la ruta heredada cuando no se proporciona `documentProvider`, para no romper consumidores existentes; la integración de producción debe exigirlo al migrar.
- **Pruebas añadidas:** cuatro casos para inyección de snapshots, inyección narrativa, fallo cerrado y compatibilidad heredada. Publicadas, no ejecutadas en esta sesión.
- **Archivos modificados:** `3/src/literary-operation-executor.ts`, `3/tests/literary-operation-executor.test.mjs`, plan, estado y documentación del executor.
- **Validación:** no se ejecutaron typecheck/build/tests localmente; CI no confirmado para este snapshot.
- **Pendiente:** definir la API host-level que configure proveedores de producción, migrar la llamada de producción a la ruta con snapshots obligatorios y verificar contratos de handlers reales.
- **Commits de código:** `6ce50b69` (integración), `d077792b` (pruebas).


### 2026-11-30 — Inventario de las 27 operaciones y auditorías exportadas
- **Objetivo:** comprobar qué parte del catálogo del executor tiene implementación real y qué falta para conectarla.
- **Trabajo:** inspección de los módulos fuente de las 27 operaciones. Se identificó la función exportada y el contrato de entrada tipado de cada auditor.
- **Resultado:** las 27 operaciones tienen auditor localizado; no se considera que tengan handler integrado. Los contratos requieren diferentes colecciones narrativas, evidencia y enlaces. `text-quality` y `style-metrics` son los únicos candidatos evidentes para adaptación inicial desde snapshot.
- **Documentación creada:** `3/docs/INVENTARIO_HANDLERS_REALES.md`, con matriz completa, clasificación de dependencias y pasos seguros.
- **Decisión:** no crear el registro de handlers por casts ni asumir que el payload opaco contiene estructuras correctas. Primero se debe acordar el DTO versionado de Carpeta 2 y escribir adaptadores validados.
- **Validación:** lectura estática del repositorio; no se ejecutaron funciones, typecheck, build ni pruebas.
- **Commit del inventario:** `5d631be5`.


## 2026-11-30 — Primeros handlers snapshot-first

- **Inspección previa:** `TextQualityInput` y `StyleMetricsInput` extienden directamente `DocumentSnapshot`; ambos solo requieren además `requestId`. Se confirmó que no necesitan campos narrativos ni opciones inferidas.
- **Implementación:** creado `src/literary-handler-adapters.ts` con `createSnapshotLiteraryHandlerRegistry()`. El handler de calidad llama a `analyzeTextQuality`; el de métricas llama a `analyzeStyleMetrics`.
- **Cambio de integración:** `literary-operation-executor.ts` acepta `LiteraryOperationHandlerRegistry` parcial en lugar de exigir el registro completo. El dispatcher ya comprobaba la presencia del handler solicitado y rechaza IDs sin registro.
- **Reglas:** el contexto debe existir; debe contener exactamente un snapshot; proyecto y documentId deben coincidir con la solicitud. No hay elección implícita cuando la solicitud contiene varios documentos.
- **Pruebas:** creado `tests/literary-handler-adapters.test.mjs` con cinco escenarios: text-quality y evidencia; style-metrics e identidad lingüística; operación seleccionada; rechazo multi-documento; rechazo de operación no registrada.
- **Exportación:** adaptadores publicados desde `src/index.ts`.
- **Límite:** solo dos de 27 operaciones están conectadas en esta factory. Las restantes requieren estructuras narrativas tipadas de Carpeta 2; no se crean placeholders.
- **Validación:** pruebas escritas, no ejecutadas. No se declara build, typecheck ni CI verde.


## 2026-11-30 — Especificación de brecha de DTO narrativo

- **Inspección:** se revisaron los productores actuales de Carpeta 2 para menciones nominales, candidatos pronominales y referencias descriptivas con perfiles aprobados, además de las envolturas genéricas de handlers.
- **Hallazgo:** no hay en esos contratos un productor verificable que entregue IDs de afirmación, relaciones entre afirmaciones, orden cronológico narrativo o fases de motivación. Los IDs de entidad y menciones no son sustitutos semánticos.
- **Documento:** `docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md` describe los datos actuales, brechas para `narrative-assertion-recurrence`, `narrative-relationship-audit`, `narrative-timeline-audit` y `character-motivation-audit`, y un sobre conceptual versionado.
- **Límite de cambios:** solo se modificó Carpeta 3. No se alteró Carpeta 2 ni el contrato compartido.
- **Decisión:** mantener esas operaciones sin handler hasta que Carpeta 2 entregue los datos explícitos y existan pruebas de cruce JSON. No inventar eventos, relaciones o cronología.


### 2026-11-30 — Prueba de resultado parcial

Se incorporó un escenario de estrés acotado para `text-quality`: 5.002 repeticiones de una palabra, con expectativa de truncamiento en el límite de 5.000 hallazgos. La prueba valida el estado parcial externo e interno y la propagación de las omisiones. No se ejecutó localmente; pendiente de CI.


### 2026-11-30 — Conexión de recurrencia nominal

Se verificó que Carpeta 2 produce hallazgos `entity-mention` con candidatos, estado, evidencia y procedencia, y que Carpeta 3 ya disponía de `adaptNarrativeEntityMentions` para validar y contar recurrencias sin volver a extraer nombres. Se añadió la operación separada `narrative-entity-recurrence`, conectada al DTO `payload.entityMentionDiscovery` del proveedor narrativo. Se exige un solo snapshot, coincidencia de proyecto/documento/revisión y evidencia literal; los homónimos ambiguos se excluyen y no se fusionan. El estado parcial y las omisiones upstream se propagan al executor. Se añadieron tres pruebas de handler. No se ejecutaron; pendiente validar build/typecheck/tests.


### 2026-11-30 — Corrección de expectativas del dispatcher tras CI

La primera ejecución de GitHub Actions mostró que TypeScript typecheck pasó, pero dos pruebas antiguas fijaban el tamaño de capacidades en 27 y fallaron al crecer el dispatcher a 28 IDs. Se actualizó el número esperado en `tests/literary-quality-adapter.test.mjs` y `tests/text-quality.test.mjs`. No se modificó la implementación para ocultar el nuevo ID. Nueva CI pendiente.


### 2026-11-30 — Composición E2E del análisis pronominal

Se añadió una prueba de integración que conecta el productor real `discoverPronounAntecedentCandidates` con el adaptador DTO `adaptNarrativePronounAntecedents` y después con `adaptPronounAntecedentReportToEditorialFindings`. Cada frontera cruza JSON roundtrip. Se valida la ambigüedad como hallazgo candidato y no confirmado, con tres evidencias literales (pronombre y dos antecedentes) ligadas al mismo proyecto, documento y revisión. No se altera el texto. No se añade handler: este pipeline produce hallazgos editoriales y necesita un contrato de agregación antes de exponerse como operación.

Se revisó el fallo de la suite conjunta: Carpeta 1 tiene una aserción que busca `Map` como palabra en el JSON completo y coincide con `offsetMapModule`; el fallo está en `1/tests/language-runtime-profile.test.mjs`. Carpeta 3 no modificará esa carpeta.


### 2026-11-30 — Composición E2E de referencias descriptivas

Se agregó una prueba de integración que ejecuta `discoverReviewedDescriptiveReferences` de Carpeta 2 sobre dos perfiles aprobados que comparten una descripción, serializa su resultado, lo valida con `adaptNarrativeDescriptiveReferences`, vuelve a serializar y lo convierte a hallazgos mediante `adaptNarrativeDescriptiveReferencesToEditorialFindings`. El caso verifica que la coincidencia compartida produce un hallazgo candidato/no revisado; conserva una evidencia primaria del texto objetivo y dos evidencias históricas relacionadas, cada una comprobada contra su snapshot exacto. La identidad queda sin resolver y los tres textos permanecen intactos. No se registra handler nuevo porque falta el contrato de agregación de hallazgos. Prueba escrita, pendiente de CI.


### 2026-11-30 — CI del pipeline descriptivo

GitHub Actions confirmó éxito del workflow de Carpeta 3 y del workflow 2→3 para el commit `049803fc49f4a2663df25f7306c9466d31430270`. En la matriz conjunta 1→2→3, typecheck/build, suites de Carpeta 2 y Carpeta 3 y pruebas reales de integración terminaron correctamente. El único fallo restante es Carpeta 1: prueba `language-runtime-profile.test.mjs:145`, cuya expresión regular detecta el identificador JSON `offsetMapModule` como si fuera una instancia Map. Es un defecto de prueba de la carpeta propietaria; se deja intacta desde Carpeta 3.


### 2026-11-30 — Contrato de lote editorial

Se cerró la brecha de composición entre adaptadores: ambos conversores de hallazgos (pronombres y referencias descriptivas) ahora exponen el estado de completitud recibido del productor. Se añadió `aggregateEditorialFindingBatches`, que compone resultados por fuente, conserva warnings/omissions con su `sourceId`, propaga estados parciales, rechaza colisiones de IDs y crea una copia inmutable independiente de datos JSON. No aplica deduplicación semántica ni cambia el estado editorial.

Pruebas nuevas: agregación de fuentes completas, propagación parcial, entrada serializada, colisiones de fuentes/hallazgos, rechazo de contratos malformados y lote vacío. Además, se añadió E2E real 2→3 con ambos productores narrativos y ambos adaptadores de hallazgos. La agregación sigue siendo una capa de composición, no un handler/operación del executor. CI pendiente.


### 2026-11-30 — Corrección de tipo y CI del lote editorial

La primera validación CI detectó que `report.status` del adaptador descriptivo no quedaba estrechado para TypeScript. Se corrigió usando el estado ya validado (`complete | partial`). CI Área 3 #46358612128: typecheck y suite aprobados, 825/825. CI 2→3 #46358612042: typecheck/build, pruebas de Carpeta 2, Carpeta 3 y E2E aprobadas. La matriz 1→2→3 #46358612044 pasó typecheck/build, pero volvió a detenerse en la suite de Carpeta 1. No se atribuye ese fallo al lote editorial ni se modifica código de la carpeta propietaria.


### 2026-11-30 — Límite de tamaño del lote

Se endureció la agregación con un máximo de 16 MiB UTF-8 para el contenido clonado, manteniendo el máximo de 250.000 nodos y 20.000 hallazgos. Se añadió una prueba de rechazo de lote excesivo. Validación CI pendiente.


### 2026-11-30 — CI final del lote editorial acotado

La primera prueba del límite de 16 MiB falló por la propia fixture: el texto superaba el máximo de `impact` y la validación estructural lo rechazaba antes de llegar al clonador. La fixture se cambió a un campo adicional serializado para ejercitar el límite correcto. Resultado final: CI Área 3 #46358902844, typecheck y 826/826; CI 2→3 #46358902918, build/typecheck, suites 2 y 3 y E2E aprobados. Matriz 1→2→3 #46358902971 pasó compilación, suites 2 y 3 e integración, pero terminó en fallo por Carpeta 1. No se modificó Carpeta 1.


### 2026-11-30 — Preservación de limitaciones y composición de auditorías de personaje

Se amplió `EditorialFindingBatchSource` con `limitations`, preservadas por fuente y separadas de warnings/omissions. Se añadieron pruebas unitarias para validación y conservación. Se creó una prueba de composición de los adaptadores de acciones y conocimiento de personajes que comprueba JSON roundtrip, hallazgos candidate/unreviewed, evidencia exacta, limitaciones y advertencias de filas omitidas. No se conecta un productor inexistente ni se añade un handler al executor.


### 2026-11-30 — Validación CI de los adaptadores de personaje

Área 3 #46359316479: typecheck/build y 830/830 pruebas aprobadas. Integración 2→3 #46359316392: typecheck/build, suites 2 y 3 e integración E2E aprobadas. La matriz 1→2→3 #46359316407 había aprobado la compilación de las tres áreas; su suite de Carpeta 1 seguía ejecutándose al registrar la bitácora, por lo que el resultado conjunto queda pendiente.


### 2026-11-30 — Estado de cobertura en adaptadores de personaje

Se detectó y corrigió que las limitaciones del informe de auditoría de origen no llegaban a los resultados de los cinco adaptadores. Se añadieron validación de mensajes, propagación de limitaciones y un estado explícito `complete/partial` determinado por elementos no convertibles. Se acotaron las colecciones de señales/transiciones y se extendió la prueba de lote para componer los cinco adaptadores de personaje.

La primera ejecución de CI reveló errores de sintaxis en las listas de limitaciones y aserciones de prueba que comparaban incorrectamente su longitud; se corrigieron antes de la validación final. CI Área 3 #46359928770: typecheck/build y 835/835 pruebas aprobadas. La validación cruzada final sigue en curso.


### 2026-11-30 — Cierre de validación del lote de cinco adaptadores

Se completaron las matrices CI: Área 3 #46359928770 (835/835); integración 2→3 #46359928767 (Carpeta 2: 463/463; Carpeta 3: 835/835; E2E: 12/12); integración 1→2→3 #46359928837 (Carpeta 1: 466/466; Carpeta 2: 463/463; Carpeta 3: 835/835; integración cruzada: 18/18). Typecheck/build de las áreas correspondientes aprobados. Las tres ejecuciones terminaron en `success`.


### 2026-11-30 — Cobertura ampliada de los adaptadores de personaje

Se extendió la propagación de limitaciones de origen y el estado `complete/partial` a diálogo, objetivos/decisiones, memoria, motivación, agencia narrativa y relaciones. Se añadieron pruebas para comprobar la propagación de limitaciones y el marcado parcial ante elementos no convertibles. Área 3: 841/841; integración 2→3: Carpeta 2 463/463, Carpeta 3 841/841 y E2E 12/12; ambas matrices aprobaron compilación y typecheck. La matriz 1→2→3 seguía en ejecución al registrar la entrada.


### 2026-11-30 — Cierre de CI de los once adaptadores

Tras extender `complete/partial` y la propagación de limitaciones a seis adaptadores adicionales, las matrices aprobaron: Área 3 841/841; 2→3: Carpeta 2 463/463, Carpeta 3 841/841, E2E 12/12; 1→2→3: Carpeta 1 466/466, Carpeta 2 463/463, Carpeta 3 841/841, integración cruzada 18/18. Typecheck/build aprobados en todas las áreas requeridas. Tres ejecuciones concluyeron en `success`.


### 2026-11-30 — Estado y limitaciones en adaptadores de diálogo

Se reforzaron dialogue-quality-finding-adapter y conversation-flow-finding-adapter: ahora informan complete/partial, validan la lista de limitaciones del reporte y propagan las limitaciones originales. Se añadieron cuatro pruebas (dos por adaptador) para propagación, parcialidad y rechazo de datos malformados. No se cambió el registro de handlers ni se incorporó interpretación semántica.

CI Área 3 #46362091335: typecheck/build y 845/845 pruebas aprobadas. CI 2→3 #46362091324: Carpeta 2 473/473, Carpeta 3 845/845 e integración E2E 12/12 aprobadas. La matriz 1→2→3 #46362091344 falló en 1/src/language-candidate-evaluation.ts por una unión de tipos sin estrechar antes de acceder a metrics y warnings; es un fallo externo a 3/ y queda documentado sin modificar el área 1. Commit de código: 9a07b825433fb08ed14db8f6af50139ae1f4e3c8.


### 2026-11-30 — Revalidación del snapshot tras adaptadores de diálogo

Se revisaron los resultados reales de GitHub Actions para el commit `9cc8feb298f661d0c202fc0f6f006de422726b13`. Área 3 #46362298987 terminó `success` en typecheck, build y suite; la integración 2→3 #46362299099 terminó `success` en typecheck/build de ambas áreas, suites de Carpetas 2 y 3 y pruebas E2E. Por tanto, el snapshot verde incluye las diez pruebas de `narrative-timeline-finding-adapter.test.mjs`; ya no queda pendiente confirmar su ejecución básica en CI.

La matriz 1→2→3 #46362298973 terminó `failure` durante typecheck de Carpeta 1, antes de ejecutar las suites: TS2339 en `1/src/language-candidate-evaluation.ts`, al acceder a `metrics` y `warnings` sobre la unión `LanguageEvidenceResult`. Se deja constancia como bloqueo externo, sin modificar archivos de Carpeta 1.

Próxima tarea de Carpeta 3: extender y probar el contrato de cobertura `complete/partial`, propagación de limitaciones y diagnóstico de señales omitidas en los adaptadores restantes de causalidad, exposición, ritmo, subtramas, preparación y cronología. Esta actualización solo registra evidencia de CI; no afirma que esa ampliación esté implementada.


### 2026-11-30 — Cobertura y limitaciones en seis adaptadores narrativos

Se implementó un contrato compartido de cobertura para los adaptadores de causalidad, exposición, ritmo, subtramas, preparación y cronología. Cada resultado expone `status: complete | partial`, valida y propaga `report.limitations`, y queda en estado parcial cuando se omiten señales no convertibles o la auditoría fuente excluyó elementos ambiguos. Se conserva el significado específico de cada contador de exclusión y no se infiere que una limitación semántica por sí sola implique cobertura parcial.

Se añadieron 18 pruebas nuevas (tres por adaptador) para parcialidad por omisión, preservación de limitaciones, rechazo de metadatos malformados y exclusiones upstream. Las salidas continúan `candidate/unreviewed`; no se confirma automáticamente ningún defecto ni se edita el manuscrito. La validación de GitHub Actions queda pendiente al registrar esta entrada.


### 2026-11-30 — Validación final del contrato común de cobertura

Área 3 CI #46362992327 aprobó typecheck/build y 863/863 pruebas. La integración 2→3 #46362992436 aprobó Carpeta 2 (473/473), Carpeta 3 (863/863) y E2E (12/12). Las 18 pruebas nuevas distribuidas entre los seis adaptadores pasan dentro de la suite de Área 3.

La matriz 1→2→3 #46362992448 aprobó compilación/typecheck de las tres áreas, suite de Carpeta 2 (473/473), suite de Carpeta 3 (863/863) y E2E (18/18), pero no quedó globalmente verde por una prueba de Carpeta 1 (487/488): `1/tests/language-candidate-evaluation.test.mjs:110` esperaba parcialidad cuando un fixture agotaba su presupuesto interno, pero recibió `complete`. Se registra como incidencia externa a `3/`; no se altera código de Carpeta 1.


### 2026-11-30 — Salidas de adaptadores conectables al lote editorial

Se alinearon los seis adaptadores narrativos con la forma de entrada de `aggregateEditorialFindingBatches`: ahora exponen estado de cobertura, hallazgos, advertencias, omisiones y limitaciones. La nueva utilidad `createFindingAdapterDiagnostics` produce omisiones acotadas cuando se descartan señales no convertibles o cuando el informe fuente excluyó material ambiguo. Las limitaciones de auditoría siguen preservándose por separado y no se convierten automáticamente en defectos.

El contrato compartido se exportó en el punto de entrada público. Se añadieron aserciones en las pruebas de cada adaptador para comprobar la forma de warnings/omissions. CI pendiente para el snapshot actual.


### 2026-11-30 — CI verde para diagnósticos compatibles con el agregador

Se verificó el snapshot `ad9c051e27273ceb6a91ab5889244cc44d103fd8` en las tres matrices: Área 3 aprobó typecheck/build y 863/863 pruebas (#46363589461); integración 2→3 aprobó Carpeta 2 473/473, Carpeta 3 863/863 y E2E 12/12 (#46363589473); integración 1→2→3 aprobó Carpeta 1 488/488, Carpeta 2 473/473, Carpeta 3 863/863 y E2E 18/18 (#46363589460). Todas concluyeron `success`.

Una ejecución intermedia detectó un error sintáctico en la declaración del adaptador de subtramas; se reparó y se volvió a ejecutar la matriz completa. No se considera validado el intento intermedio, sino únicamente el snapshot final verde. Los seis resultados de adaptadores ya pueden conectarse directamente al lote editorial sin reconstruir diagnósticos.


### 2026-11-30 — Catálogo público de capacidades sin promesas falsas

La revisión del dispatcher mostró que el punto de entrada exponía 28 IDs como capacidades aunque `createSnapshotLiteraryHandlerRegistry()` solo integra tres handlers. Se corrigió `literaryQualityAdapter.getCapabilities()` para listar exclusivamente las tres operaciones ejecutables en el registro incorporado. Los 28 `LITERARY_OPERATION_IDS` siguen siendo IDs reconocidos por el dispatcher y pueden ser atendidos por registros anfitriones adicionales; validar que un nombre sea conocido no afirma que el handler local exista. Se agregó una prueba que verifica explícitamente esa separación. Matrices CI pendientes para el nuevo snapshot.


### 2026-11-30 — Handler snapshot-first para recurrencia de afirmaciones

Se añadió el handler `narrative-assertion-recurrence` que llama a `analyzeNarrativeAssertionRecurrence` con el snapshot resuelto y el DTO explícito `assertionDiscovery`. El DTO incluye estado upstream, referencias anotadas, warnings y omissions. El handler valida los mensajes y límites, respeta `minOccurrences`, propaga parcialidad y registra exclusiones ambiguas sin transformarlas en defectos confirmados. Las evidencias se validan contra el texto/revisión exactos mediante el analizador existente.

Se incorporaron cuatro pruebas: ejecución y preservación de evidencias, propagación parcial upstream, parcialidad por exclusiones ambiguas y cierre seguro cuando falta el DTO. Las tres matrices CI aprobaron el snapshot `7b6a5d82c39b99f2dec6d0c8186dd5e57e74667d`: Área 3 868/868; integración 2→3 473/473 + 868/868 + E2E 12/12; integración 1→2→3 491/491 + 473/473 + 868/868 + E2E 18/18.

Límite aún abierto: el productor real del DTO `assertionDiscovery` en Carpeta 2 no está demostrado ni implementado por este cambio. Por tanto, la capacidad de Carpeta 3 ya existe y está probada con el contrato, pero la conexión automática extremo a extremo de ese DTO queda pendiente.


### 2026-11-30 — Conexión de extremo a extremo del DTO de recurrencia

La revisión de Carpeta 2 mostró que no existía un productor real de `assertionDiscovery`. Se añadió uno al registro de ejecución de Carpeta 2: `assertion-recurrence`. Produce `narrative.assertion-recurrence-candidates` con el DTO por documento que espera Carpeta 3. La detección está limitada a oraciones repetidas literalmente tras normalización Unicode, minúsculas y espacios. No se infiere que paráfrasis sean la misma afirmación ni se clasifica semánticamente el contenido. La evidencia se ancla al proyecto, documento, revisión y fragmento exactos. Se añadieron pruebas de productor, handler y contrato de registro.

En el commit `b83e2d7b3aac421faf5db29d873b811f9713c86e`, la integración 2→3 aprobó Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12. La matriz global seguía ejecutándose; se actualizará tras comprobar el snapshot final.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### 2026-11-30 — Prueba E2E de recurrencia

La integración 2→3 ahora prueba el recorrido completo del nuevo tipo de candidato: Carpeta 2 produce recurrencias textuales exactas, el DTO cruza un JSON roundtrip y Carpeta 3 lo consume por medio de su executor y registro real de handlers. Se comprueba el agrupamiento, las dos ocurrencias y la identidad de la evidencia contra el snapshot. La prueba no presupone que paráfrasis sean equivalentes ni convierte la repetición textual en un defecto editorial automáticamente. CI pendiente.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### 2026-11-30 — Proveedor real en la integración 2→3

Se eliminó el DTO artesanal de la prueba E2E de recurrencia. La prueba utiliza el proveedor real de Carpeta 2 como `narrativeProvider` del executor de Carpeta 3, con JSON roundtrip para simular el intercambio de datos. Esto acerca la integración al contrato que puede usar el anfitrión y comprueba que el contexto de Carpeta 3 recibe un envelope válido sin acoplarse a la implementación interna del productor. CI pendiente.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.


### 2026-11-30 — Segunda ruta del proveedor 2→3

Se amplió la integración para que el mismo proveedor sirva tanto a la recurrencia de afirmaciones como a la recurrencia de entidades. La ruta de entidades exige un catálogo de canon suministrado por el anfitrión y no deduce identidades del texto. La nueva E2E ejecuta el proveedor real de Carpeta 2 y el handler de Carpeta 3 a través del executor, después de serializar el envelope. Se valida que las dos evidencias apunten al snapshot correcto. CI pendiente.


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


### 2026-11-30 — Informe editorial priorizado, primera entrega LIT-015

**Objetivo:** convertir lotes editoriales existentes en una salida priorizada y trazable sin duplicar auditorías ni modificar el manuscrito.

**Archivos creados**
- `3/src/editorial-finding-report.ts`
- `3/tests/editorial-finding-report.test.mjs`
- `3/docs/INFORME_PRIORIZADO_HALLAZGOS.md`

**Archivos modificados**
- `3/src/editorial-finding-batch.ts`: se conserva la relación de procedencia `findingId → sourceId`.
- `3/tests/editorial-finding-batch.test.mjs`: prueba de preservación de procedencia.
- `3/src/index.ts`: exportación pública del informe.
- `3/ESTADO_Y_PROGRESO.md`, `3/PLAN_DE_TRABAJO.md` y esta bitácora: estado y límites documentados.

**Decisiones:** prioridad determinista basada solo en severity; sin score numérico, confianza no calibrada, deduplicación semántica ni generación de recomendaciones/alternativas. La navegación se entrega como localizador UTF-16 para que el anfitrión la implemente.

**Pruebas:** se añadieron seis pruebas nuevas en total (cinco del informe y una de procedencia del lote). No se ejecutaron localmente en esta sesión; la validación queda pendiente de CI del commit publicado.

**Resultado y límites:** capacidad parcial de informe priorizado; no equivale a cerrar LIT-015 ni a habilitar todas las auditorías. No se modificó ninguna ruta fuera de `3/`.


### 2026-11-30 — Corrección de tipado y versionado del informe LIT-015

La primera ejecución del workflow 2→3 encontró dos errores TS2352/TS2379 en el nuevo módulo de informe: estrechamiento de tipos al validar DTOs y propiedades opcionales exactas. Se corrigió el acceso al hallazgo mediante el tipo público validado, manteniendo las comprobaciones de estructura.

También se elevó `EDITORIAL_FINDING_BATCH_VERSION` a 1.1.0 porque `findingSources` amplía el contrato de salida. El informe exige ahora esa versión explícita. Se añadió una prueba del versionado. El resultado de CI del commit correctivo queda pendiente.


### 2026-11-30 — Validación final CI del informe priorizado

El commit correctivo `8a0d94a14ed0394775f1f6e647f6939335abd57b` pasó:
- CI Área 3 #46367882289: typecheck/build, 875/875 pruebas.
- CI 2→3 #46367882345: Área 2 485/485, Área 3 875/875, E2E 14/14.
- CI global #46367882247: typecheck/build de áreas 1/2/3, Área 1 513/513, Área 2 485/485, Área 3 875/875 y E2E 20/20.
No hubo fallos ni pruebas omitidas. El informe priorizado está validado como primera capa parcial; no cierra LIT-015.


### 2026-11-30 — Integridad UTF-16 en evidencia primaria

**Hallazgo:** `createEditorialFinding` comprobaba límites, identidad y extracto literal, pero no impedía que `start` o `end` dividieran un par sustituto UTF-16. La ruta de evidencia relacionada sí tenía esa protección.

**Cambio en Carpeta 3:**
- Se centralizó `splitsSurrogatePair` y se aplica a la evidencia primaria.
- La evidencia primaria y relacionada comparten ahora la misma regla de límites Unicode.
- Se añadieron dos casos negativos (inicio y final dentro del par) y un caso positivo (par completo).
- Se actualizó `docs/TAXONOMIA_HALLAZGOS.md`.

**Alcance:** solo `3/`; no se modificaron las carpetas 1/2 ni el texto de ningún manuscrito. No cambia la convención UTF-16 inclusivo/exclusivo ni la versión de la taxonomía.

**Validación:** pruebas escritas; typecheck/build/suite/CI pendientes para el commit de este cambio. No se declara aprobado hasta obtener resultados reales.


### 2026-11-30 — Validación de taxonomía en la frontera del lote editorial

**Hallazgo:** el agregador de lotes comprobaba que dominio, categoría, gravedad y alcance fueran cadenas no vacías, pero no contrastaba esos valores con los vocabularios controlados. Un resultado JSON alterado o producido por un proveedor externo podía atravesar esa frontera con etiquetas desconocidas y contaminar el informe priorizado.

**Cambios en Carpeta 3:**
- src/editorial-finding-batch.ts: valida dominio, categoría, gravedad y alcance usando los vocabularios exportados por la taxonomía.
- tests/editorial-finding-batch.test.mjs: cuatro casos negativos tras JSON roundtrip (dominio, categoría, gravedad y alcance).
- src/finding-taxonomy.ts: se ordenó la ubicación del validador UTF-16 compartido para mantenerlo antes de los constructores que lo utilizan.
- Se actualizó la documentación del informe y este registro.

**Alcance:** exclusivamente 3/. Sin cambios en Carpetas 1/2, contratos globales o manuscritos.

**Validación:** pruebas añadidas; no se declara typecheck, build ni suite aprobados hasta disponer de ejecución CI del commit correspondiente.


### 2026-11-30 — Conservación de evidencia cruzada en el informe LIT-015

**Hallazgo:** el constructor multi-snapshot producía `relatedEvidence` con pasajes de apoyo de otras revisiones/documentos, y el lote podía conservar esos datos, pero el informe priorizado solo proyectaba `finding.evidence`. La salida editorial perdía el contexto necesario para explicar alertas de continuidad.

**Cambios exclusivamente en Carpeta 3:**
- `src/editorial-finding-report.ts`: nuevo tipo `PrioritizedEditorialRelatedEvidence`, proyección separada y validación de localizador, tipo de relación, procedencia y timestamp.
- `tests/editorial-finding-report.test.mjs`: prueba de extremo a extremo desde `createEditorialFindingAcrossSnapshots` a través del lote hasta el informe; verifica documento, revisión, extracto, relación y fuente.
- `docs/INFORME_PRIORIZADO_HALLAZGOS.md`: contrato y límites documentados.

La evidencia primaria y la relacionada no se fusionan. Se conserva la procedencia; no se deduce identidad, causalidad ni contradicción, y el informe no modifica manuscritos. CI/typecheck/build/suite del nuevo snapshot pendientes.

### CI de conservación de evidencia cruzada — 2026-11-30

El commit `e6ab331a3c12571495764d938c63ddbefd1d5dfe` pasó el workflow de Área 3 #46463671626 (typecheck/build/suite) y el workflow 2→3 #46463671543 (compilación, suites de Carpetas 2 y 3 e integración E2E). La matriz global 1→2→3 #46463671602 seguía en ejecución al documentar. No se declara validada hasta que termine.


### 2026-11-30 — Empates cronológicos en evolución de relaciones

**Hallazgo:** `auditCharacterRelationshipProgression` ordenaba eventos empatados por posición textual e ID para estabilizar la salida, pero luego podía interpretar ese desempate técnico como secuencia narrativa. En particular, podía elegir arbitrariamente un evento empatado como antecedente del siguiente acontecimiento.

**Cambio en Carpeta 3:**
- `src/character-relationship-audit.ts`: versión 0.2.0; cuenta eventos por `chronologyOrder` y excluye toda transición adyacente que dependa de un grupo con empate, incluidas las fronteras del grupo empatado.
- El reporte expone `excludedUnorderedEventPairs` para que la exclusión sea visible y auditable.
- `tests/character-relationship-audit.test.mjs`: prueba con dos eventos empatados entre un evento anterior y uno posterior; comprueba que no se invente ninguna transición.
- `docs/AUDITORIA_RELACIONES_PERSONAJES.md`: contrato y limitación documentados.

El orden textual solo estabiliza la presentación; no resuelve empates cronológicos. No se fusionan perspectivas ni líneas temporales, no se declara incoherencia y no se modifica el manuscrito. Validación CI pendiente para el nuevo commit.

### CI — empates cronológicos en relaciones (2026-11-30)

El commit de código `ba90256a9146290c4572e41f90bf08f23c74ac8b` pasó:
- Área 3 #46464395359: typecheck, build y suite automatizada en `success`.
- Integración 2→3 #46464395388: build, suites de Carpetas 2 y 3 e integración E2E en `success`.
- Matriz global 1→2→3 #46464395375: typecheck/build de las tres áreas, suites de Carpetas 1, 2 y 3 y pruebas de integración cruzada en `success`.

El primer intento de CI de este cambio detectó una aserción de documentación ausente en la limitación del reporte; se añadió la limitación explícita, se volvió a ejecutar la matriz y los tres workflows terminaron correctamente. El resultado aprobado corresponde al commit corregido indicado arriba.

### 2026-11-30 — Orden indeterminado en propagación de consecuencias

**Hallazgo:** `auditCharacterConsequencePropagation` agrupaba en una misma señal temporal los progenitores con orden igual o posterior al impacto derivado. Un empate no demuestra que el progenitor sea posterior: simplemente no establece precedencia.

**Cambios en Carpeta 3:**
- `src/character-consequence-propagation-audit.ts`: versión 0.2.0; nuevo motivo `impact-parent-chronology-unordered`. Los empates se excluyen de las cadenas y no se etiquetan como inversión temporal; solo un progenitor estrictamente posterior conserva `impact-parent-is-not-chronologically-earlier`.
- `src/character-consequence-finding-adapter.ts`: la nueva señal se convierte en hallazgo informativo (`severity=info`), no en alerta major.
- `tests/character-consequence-propagation-audit.test.mjs` y `tests/character-consequence-finding-adapter.test.mjs`: pruebas para la señal, exclusión de cadena, severidad y correspondencia de taxonomía.
- Documentación de auditoría y adaptador actualizada a sus nuevas versiones.

La detección de ciclos continúa separada de la validación temporal. Los enlaces siguen siendo anotaciones previas, no pruebas de causalidad. No se modifican manuscritos ni carpetas 1 y 2. CI pendiente para este cambio.

### 2026-11-30 — Empate cronológico en repercusiones entre tramas

**Hallazgo:** `auditNarrativeThreadImpacts` trataba un origen y destino con igual `chronologyOrder` como si el origen no precediera al destino. Ese caso no prueba inversión temporal: el orden es indeterminado.

**Cambios en Carpeta 3:**
- `src/narrative-thread-impact-audit.ts`: versión 0.2.0; nueva señal `impact-events-chronology-unordered`. El enlace empatado queda fuera de los recuentos de repercusión; solo un origen estrictamente posterior conserva la señal de orden temporal no anterior.
- `src/narrative-thread-impact-finding-adapter.ts`: la señal nueva se convierte en hallazgo informativo (`severity=info`), no en alerta major.
- `tests/narrative-thread-impact-audit.test.mjs` y `tests/narrative-thread-impact-finding-adapter.test.mjs`: cobertura del empate, exclusión del recuento y mapeo informativo.
- Documentación de auditoría y adaptador actualizada.

El criterio es coherente con las auditorías de relaciones y propagación de consecuencias: el empate no establece precedencia. No se infiere causalidad ni se modifica el manuscrito. CI pendiente.

### 2026-11-30 — Auditoría de ciclos repetidos en subtramas

**Hallazgo:** la auditoría de subtramas solo inspeccionaba la primera anotación `abandoned` y la primera `resolved` de cada línea narrativa. En hilos con varios ciclos de cierre y reapertura, las señales posteriores podían quedar sin revisar.

**Cambios:**
- `src/narrative-subplot-audit.ts`: versión 0.2.0; ahora procesa cada evento `abandoned` y cada evento `resolved`, emitiendo señales por ciclo con la primera actividad posterior compatible.
- Para una resolución, busca directamente el primer evento posterior de tipo `resumed`, `advanced` u `obstructed`; eventos intermedios `paused`, `abandoned`, `unknown` o `intentionally-open` ya no ocultan un avance posterior.
- `tests/narrative-subplot-audit.test.mjs`: prueba con dos abandonos y dos avances, una resolución y un avance posterior; verifica que no se pierdan ciclos.
- `docs/AUDITORIA_SUBTRAMAS_LINEAS_NARRATIVAS.md`: versión 0.2.0 y contrato documentado.

Se mantienen las señales como candidatas para revisión: una secuela, un nuevo ciclo o una reinterpretación pueden ser intencionales. No se alteran carpetas 1 y 2 ni el manuscrito. CI pendiente.

### 2026-11-30 — Validación de posiciones cronológicas no negativas

**Hallazgo:** `auditNarrativeTimeline` exigía enteros seguros, pero aceptaba valores negativos. Esto era inconsistente con las auditorías de relaciones, consecuencias y subtramas, que modelan `chronologyOrder` como posición ordinal no negativa.

**Cambios:**
- `src/narrative-timeline.ts`: versión 0.2.0; rechaza `chronologyOrder < 0` y mantiene la validación de entero seguro.
- `tests/narrative-timeline.test.mjs`: prueba explícita para posiciones negativas y valores fraccionarios.
- `docs/AUDITORIA_CRONOLOGIA_NARRATIVA.md`: contrato y versión documentados.

No se deduce cronología desde el texto ni se comparan líneas temporales distintas. No se modifican carpetas 1 y 2 ni el manuscrito. CI pendiente.

### 2026-11-30 — Límite de resultados en auditoría cronológica

**Hallazgo:** el módulo podía generar hasta decenas de millones de pares de inversión a partir de 10.000 eventos, aunque el adaptador editorial solo admite 10.000 señales. Esto permitía consumo excesivo de memoria y tiempos de ejecución, sin aportar un resultado consumible.

**Cambios:**
- `src/narrative-timeline.ts`: versión 0.3.0; límite explícito de 10.000 inversiones por ejecución. Al superar el presupuesto, falla con `RangeError` y solicita dividir el análisis en lotes; no trunca silenciosamente.
- Añadida una vía rápida para líneas cuya cronología ya está ordenada, evitando comparar todos sus pares.
- `tests/narrative-timeline.test.mjs`: prueba de exceso de presupuesto (143 eventos producen más de 10.000 pares) y prueba de vía rápida sin inversiones.
- Documentación de auditoría y adaptador alineada con versión y límite.

El contrato conserva todas las inversiones dentro del presupuesto, sin falsos negativos por truncamiento. No se modifican carpetas 1 y 2 ni el manuscrito. CI pendiente.

### 2026-11-30 — Validación estricta del adaptador de cronología

**Hallazgo:** el adaptador comprobaba que los órdenes fueran enteros seguros y que existiera una inversión, pero aceptaba posiciones ordinales negativas y metadatos identificativos excesivamente largos en informes recibidos externamente.

**Cambios:**
- `src/narrative-timeline-finding-adapter.ts` versión 0.2.0: exige posiciones temporales no negativas e IDs de línea temporal y afirmaciones no vacíos y de hasta 256 caracteres.
- `tests/narrative-timeline-finding-adapter.test.mjs`: añade prueba para órdenes negativos e identificadores fuera del límite; las señales se omiten y la cobertura queda marcada como parcial.
- Actualizada la documentación del adaptador.

Las evidencias siguen pasando por la validación del constructor editorial contra el snapshot exacto. No se modifica el manuscrito ni se alteran las carpetas 1 y 2. CI pendiente.

### 2026-11-30 — Validación estructural de enlaces ambiguos

**Hallazgo:** el auditor de relaciones descartaba referencias ambiguas antes de validar su `relatedAssertionId`. Un identificador vacío o excesivamente largo podía quedar oculto por el estado ambiguo, mientras el analizador de recurrencias sí validaba ese campo antes de excluir la referencia.

**Cambios:**
- `src/narrative-relationship-audit.ts` versión 0.2.0: valida cualquier `relatedAssertionId` presente antes de filtrar referencias ambiguas. Las referencias ambiguas siguen excluidas de los enlaces e índices, pero los errores estructurales no quedan ocultos.
- `tests/narrative-relationship-audit.test.mjs`: regresión para destino vacío en referencia ambigua.
- Actualizadas `docs/AUDITORIA_ENLACES_NARRATIVOS.md` y `docs/CONTRATO_REFERENCIAS_AFIRMACIONES.md`.

No se cambia el significado semántico de las relaciones ni se declara una integración nueva con Carpeta 2. No se modifican manuscritos. CI pendiente.

### 2026-11-30 — Integridad de enlaces setup/payoff entre hilos

**Hallazgo:** un payoff podía declarar un `linkedSetupId` existente en otro `threadId`. La auditoría buscaba el setup solo dentro del hilo actual y omitía silenciosamente el enlace, sin diferenciar una referencia externa de un enlace cruzado inconsistente.

**Cambios:**
- `src/narrative-preparation-audit.ts` versión 0.2.0: crea un índice global de setups respaldados y emite `payoff-linked-setup-outside-thread` cuando un payoff apunta a un setup de otro hilo. La evaluación de resolución parcial se mantiene limitada al mismo hilo.
- `tests/narrative-preparation-audit.test.mjs`: regresión para el enlace cruzado.
- Actualizada `docs/AUDITORIA_PREPARACION_RESOLUCION.md`.

La auditoría no fusiona hilos ni infiere cumplimiento de promesas. La fuente sigue siendo responsable de asignar IDs y vínculos. CI pendiente.


### 2026-11-30 — Reparación de compilación y adaptación de enlaces setup/payoff entre hilos

**Hallazgo de CI:** las matrices Área 3 y 2→3 no compilaban. La auditoría usaba el identificador inexistente `setupById` en lugar del índice global `setupsById`, y el adaptador editorial no tenía un mapeo para la señal nueva `payoff-linked-setup-outside-thread`.

**Correcciones:**
- `src/narrative-preparation-audit.ts`: resolver los enlaces mediante el índice global de setups; cuando el setup existe en otro `threadId`, emitir la señal específica con evidencia de ambos beats. La comparación temporal y la resolución parcial siguen restringidas al mismo hilo.
- `src/narrative-preparation-finding-adapter.ts`: añadir el mapeo a hallazgo candidato informativo de continuidad temporal y elevar la versión del adaptador a 0.2.0.
- `tests/narrative-preparation-finding-adapter.test.mjs`: verificar dominio, categoría, severidad y explicación de la señal nueva; incluirla en la prueba de conversión de todos los tipos admitidos.
- `docs/ADAPTADOR_HALLAZGOS_PREPARACION_RESOLUCION.md`: documentar el mapeo y sus límites.

La prueba existente de `narrative-preparation-audit.test.mjs` ya cubre el enlace cruzado y comprueba que ambos beats aparecen en la señal. El CI previo confirmó errores de TypeScript concretos en ambos módulos; las nuevas ejecuciones deben validar la corrección. No se modifican las carpetas 1 y 2 ni el manuscrito.

**Ajuste de pruebas tras la primera ejecución:** el primer workflow posterior a la reparación compiló y ejecutó 890 pruebas, con 888 aprobadas y dos aserciones nuevas incorrectas en el test del adaptador (conteo esperado desactualizado y lectura de `explanation` desde `value`). Se corrigieron ambas aserciones; no se modificó la lógica productiva por esos fallos. La validación CI del commit correctivo queda pendiente.


### 2026-11-30 — Integridad semántica y cronológica de resultados de objetivos

**Hallazgo:** la auditoría consideraba cualquier consecuencia enlazada como evidencia suficiente de un objetivo cumplido o de un resultado esperado. Esto permitía que una consecuencia `unknown`, `unrelated`, `blocks-goal` o `changes-goal`, e incluso una consecuencia anterior al objetivo, ocultara la falta de un resultado positivo posterior. Un empate cronológico tampoco debe resolver precedencia.

**Cambios:**
- `src/character-goal-decision-audit.ts` versión 0.2.0: solo considera evidencia de resultado positivo una consecuencia enlazada con efecto `advances-goal`, mismo personaje/línea temporal y orden estrictamente posterior al objetivo.
- Añade `goal-outcome-chronology-unordered` cuando el resultado positivo empata con el objetivo. El empate se reporta como indeterminado y no se convierte en ausencia de resultado.
- `src/character-goal-decision-finding-adapter.ts` versión 0.2.0: convierte el empate en hallazgo informativo de continuidad temporal.
- Pruebas nuevas: consecuencia no positiva, resultado anterior, resultado posterior válido, empate cronológico y resultado esperado no positivo.
- Documentación de auditoría y adaptador actualizada a los contratos 0.2.0.

**Validación previa del arreglo de preparación:** Área 3 #46469157282 concluyó success y la integración 2→3 #46469157287 concluyó success para el commit `aefcabf18b28d62cf59bfc266952d3821c3515d9`. La matriz global #46469157319 seguía en ejecución al iniciar esta ampliación. Los cambios de objetivos descritos aquí requieren sus propias ejecuciones CI; no se atribuye aprobación anticipada.


**CI de la auditoría de objetivos (snapshot de código y pruebas `97d1129ec764335d5becc75c04af468a9df4f959`):**
- Área 3 #46469547334: typecheck/build y 895/895 pruebas aprobadas.
- Integración 2→3 #46469547354: compilación y pruebas de las áreas 2 y 3 e integración E2E aprobadas.
- Matriz global 1→2→3 #46469547331: seguía en ejecución al registrar esta actualización; no se declara aprobada.


### 2026-11-30 — Resumen separado de todas las fases de objetivos

**Hallazgo:** el reporte agrupaba algunas fases pero no exponía conteos explícitos para objetivos establecidos, perseguidos, cuestionados, modificados o desconocidos. Esto dificultaba distinguir progreso, cambio, suspensión e indeterminación sin volver a inspeccionar las entradas.

**Cambios:**
- `src/character-goal-decision-audit.ts` versión 0.3.0: amplía cada resumen por personaje/línea temporal con `goalsEstablished`, `goalsPursued`, `goalsChallenged`, `goalsChanged` y `goalsUnknown`, manteniendo separados fulfilled, abandoned, paused y resumed.
- `src/character-goal-decision-finding-adapter.ts` versión 0.3.0 para alinear el versionado de la fuente.
- Prueba con las nueve fases posibles, una por una, que verifica que ninguna se colapse o se pierda.
- Documentación de auditoría y adaptador actualizada a 0.3.0.

La fase `paused` representa suspensión temporal anotada, `changed` modificación del objetivo y `unknown` indeterminación explícita; el auditor solo cuenta las anotaciones y no las infiere del texto. Validación CI pendiente para esta ampliación.


### 2026-11-30 — Integridad de identidad y cronología en relaciones entre personajes

**Hallazgo:** la auditoría validaba `chronologyOrder` como entero seguro, pero admitía valores negativos, y comprobaba duplicados de `eventId` después de excluir eventos ambiguos. Por ello, una colisión entre un evento ambiguo y otro respaldado podía pasar inadvertida.

**Cambios:**
- `src/character-relationship-audit.ts` versión 0.3.0: exige un orden cronológico entero seguro no negativo.
- Comprueba unicidad de `eventId` en todo el lote antes de excluir los eventos ambiguos. La ambigüedad sigue excluyendo el evento de la progresión, pero no invalida la identidad del registro.
- `tests/character-relationship-audit.test.mjs`: regresiones para orden negativo y colisión de ID entre evento ambiguo y respaldado.
- `docs/AUDITORIA_RELACIONES_PERSONAJES.md`: documenta el contrato 0.3.0.

No se fusionan perspectivas ni se infieren relaciones. Validación CI pendiente para este cambio.


**CI observado para el cambio de relaciones entre personajes (snapshot `0521489af9eb33e8a8eabcadc5797864d9efb7cb`):**
- Área 3 #46470595046: success.
- Integración 2→3 #46470595006: success.
- Matriz global 1→2→3 #46470595087: success.
- La ejecución previa del snapshot de código/pruebas `41805002834227d287496880cb837d104210347c` también aprobó Área 3 #46470577366 e integración 2→3 #46470577459; la matriz global #46470577426 concluyó success.


### 2026-11-30 — Orden indeterminado en evolución de personajes

**Hallazgo:** la auditoría de evolución ordenaba eventos empatados por posición textual e ID, y podía presentar ese orden determinista como una transición narrativa. También admitía cronología negativa y validaba IDs duplicados solo después de excluir eventos ambiguos.

**Cambios:**
- `src/character-development-audit.ts` versión 0.2.0: rechaza `chronologyOrder` negativo; exige `eventId` único para todo el lote, incluidos eventos ambiguos.
- Detecta grupos con órdenes empatados, excluye pares adyacentes dependientes de esos grupos y devuelve `excludedUnorderedEventPairs`. No genera transiciones para eventos cuya precedencia no está establecida.
- `tests/character-development-audit.test.mjs`: regresiones para cronología negativa, colisión de IDs entre evento ambiguo y respaldado, y dos eventos empatados entre un evento anterior y otro posterior.
- Documentación `AUDITORIA_EVOLUCION_PERSONAJES.md` y adaptador actualizada.

La corrección sigue la política de desempate conservadora ya aplicada a relaciones entre personajes. Validación CI pendiente.


**Ajuste de la primera ejecución CI:** la lógica de exclusión temporal compiló, pero la nueva prueba de empate falló porque el fixture buscaba dos extractos desde offsets manuales incorrectos. El fallo fue de preparación de evidencia en el test, no del algoritmo: se corrigió usando la búsqueda del extracto desde el inicio del snapshot, manteniendo los pasajes exactos. El nuevo CI debe confirmar la regresión.


**CI de evolución de personajes (snapshot de código y pruebas `94ebc4a97804bc939023a5ed65edf298778b20e4`):**
- Área 3 #46471299499: typecheck/build y 899/899 pruebas aprobadas.
- Integración 2→3 #46471299449: success.
- Matriz global 1→2→3 #46471299255: success.


### 2026-11-30 — Integridad cronológica de conocimiento y memoria de personajes

**Hallazgo:** las auditorías de conocimiento y memoria admitían órdenes cronológicos negativos, validaban IDs duplicados después de excluir eventos ambiguos y utilizaban desempates por offset/ID para procesar eventos que compartían `chronologyOrder`. En memoria, esto podía cambiar artificialmente el estado disponible de un recuerdo; en conocimiento, podía atribuir precedencia a una adquisición o corrección no ordenada.

**Cambios:**
- `src/character-knowledge-audit.ts` versión 0.2.0: orden seguro no negativo, IDs únicos en todo el lote y exclusión de eventos empatados de las comparaciones de precedencia/adquisición y corrección. Expone `excludedUnorderedEvents`.
- `src/character-memory-audit.ts` versión 0.2.0: mismo contrato de orden e identidad; excluye eventos empatados de la secuencia de formación, olvido, uso, recuerdo, corrección y disputa. Expone `excludedUnorderedEvents`.
- Adaptadores de conocimiento y memoria versión 0.2.0; no reconstruyen transiciones excluidas.
- Pruebas nuevas para orden negativo, colisión de ID con evento ambiguo y empates temporales.
- Documentación de auditorías y adaptadores actualizada.

No se infiere orden desde la posición textual ni se declara contradicción cuando el origen no establece precedencia. CI pendiente.


**Ajuste tras la primera ejecución CI:** la prueba detectó que, al excluir una formación empatada, la memoria podía interpretarse erróneamente como nunca formada. Se corrigió la lógica para preservar esa incertidumbre y evitar la señal `memory-used-before-formation` cuando existe una formación empatada excluida. También se protegió conocimiento: una adquisición empatada anterior o simultánea al uso impide afirmar que el uso precedió a la primera adquisición. Se añadieron pruebas de regresión específicas; los nuevos workflows deben validar este ajuste.


**CI final de conocimiento y memoria (snapshot `2e2cce2bcdafc68cc03f7aa91dddf264c172ddc4`):**
- Área 3 #46472433054: success, typecheck/build y 904/904 pruebas aprobadas.
- Integración 2→3 #46472433058: success.
- Matriz global 1→2→3 #46472433588: success.


### 2026-11-30 — Unicidad de identidad en acciones de personajes

**Hallazgo:** la auditoría de acciones validaba duplicados `characterId/actionId` después de excluir referencias ambiguas. Una referencia ambigua podía ocultar la reutilización de la identidad por una referencia posterior respaldada.

**Cambios:**
- `src/character-action-audit.ts` versión 0.2.0: valida unicidad de `characterId/actionId` en todo el lote antes de excluir referencias ambiguas.
- `src/character-action-finding-adapter.ts` versión 0.2.0 para alinear el contrato.
- Prueba de regresión para colisión entre una acción ambigua y una respaldada.
- Documentación de auditoría y adaptador actualizada.

La ambigüedad sigue excluyendo la acción de hallazgos; solo deja de eximirla de la integridad de identidad. CI pendiente.


**CI de integridad de acciones (snapshot `3b16c1fc43cb5e5d4bc3e3aa3dfa3c017e33dd5a`):**
- Área 3 #46472887747: success, typecheck/build y 905/905 pruebas aprobadas (el snapshot de código/prueba #46472857603 también obtuvo 905/905).
- Integración 2→3 #46472887794: success.
- Matriz global 1→2→3 #46472887736: success.


### 2026-11-30 — Integridad de identidades en motivaciones e interacciones de conflicto

**Hallazgo:** las auditorías de motivaciones y de interacción en conflictos excluían entradas ambiguas antes de comprobar duplicados. Una referencia ambigua podía ocultar una segunda entrada que reutilizara la misma identidad/evidencia.

**Cambios:**
- `src/character-motivation-audit.ts` 0.2.0: valida duplicidad de referencia de motivación y evidencia antes de excluir ambigüedad.
- `src/character-conflict-interaction-audit.ts` 0.2.0: valida `conflictEventId` e `interactionId` únicos en el lote completo antes de excluir entradas ambiguas.
- Adaptadores correspondientes alineados a 0.2.0.
- Pruebas de regresión para colisiones ambiguo/respaldado.
- Documentación de ambas auditorías y adaptadores actualizada.

La exclusión de ambigüedad se conserva para análisis y hallazgos; solo deja de eximir los controles de identidad. CI pendiente.

**Corrección durante CI:** la primera compilación detectó que el índice global `conflictEventIds` se utilizaba sin declararse en la declaración compacta del módulo. Se añadió el `Set` explícito; la validación se repite sobre el nuevo snapshot.

**Ajuste de métrica tras CI:** al conservar IDs ambiguos en el índice de unicidad, el tamaño de ese índice ya no representa el número de interacciones respaldadas. Se separó el contador `indexedInteractions` del conjunto de IDs usado para detectar duplicados. Así, los ambiguos siguen excluidos de los recuentos funcionales sin perder validación de identidad.


**CI observado (snapshot documental `59d19220980ef3db585bd037d37d9c8f3efefff5`):**
- Área 3 #46474037889: success, typecheck/build y 908/908 pruebas aprobadas.
- Integración 2→3 #46474037672: success.
- Integración contractual/global #46474037881: failure en compilación de Carpeta 1, con errores TypeScript en `canonical-document-language-segmentation.ts` (líneas 590, 732, 772–775: incompatibilidad de resultado y propiedades `warnings`, `locales`, `nextStartUtf16`, `omissions`). Carpeta 1 no fue modificada en este trabajo; se registra como bloqueo externo y no se altera aquí.


### 2026-11-30 — Integridad de identidad en agencia narrativa

**Hallazgo:** la auditoría de agencia narrativa excluía eventos ambiguos antes de comprobar la unicidad de `eventId` y de los rangos de evidencia. Una entrada ambigua podía ocultar una colisión con otra anotación respaldada.

**Cambios:**
- `src/character-narrative-agency-audit.ts` 0.2.0: valida IDs y rangos de evidencia en el lote completo antes de excluir ambigüedad.
- Adaptador de hallazgos alineado a 0.2.0.
- Pruebas de regresión para colisiones de IDs y evidencia entre eventos ambiguos y respaldados.
- Documentación de auditoría y adaptador actualizada.

Los eventos ambiguos siguen fuera de métricas y señales. No se altera la inferencia narrativa ni el manuscrito. CI pendiente.

**Ajuste detectado por CI:** al mover la validación de duplicados antes del filtro de ambigüedad, el tamaño del conjunto de IDs pasó a incluir eventos ambiguos. Se separó `indexedEvents` como contador de eventos respaldados para conservar el contrato de métricas. La prueba existente de exclusión de ambiguos detectó la regresión y se conserva como control.


**CI de agencia narrativa (snapshot `7519aaabdb8e6c55b675e0202ead04ec2691d294`):**
- Área 3 #46474854359: success, typecheck/build y 910/910 pruebas aprobadas.
- Integración 2→3 #46474854296: success.
- Matriz contractual/global #46474854312: in_progress al registrar esta actualización. El snapshot anterior de documentación/código #4b031e10499539f3d91146089dcb112c025f2bbc obtuvo success global #46474845713, además de Área 3 #46474845725 (910/910) e integración 2→3 #46474845754.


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
- **Problema detectado:** el auditor aceptaba eventos de olvido, pero no evaluaba el uso posterior de información olvidada.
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


### 2026-11-30 — Integridad de cronología en diálogos y revelaciones (versión 0.2.0)

- **Hallazgo:** la auditoría trataba una pregunta y su respuesta con el mismo `chronologyOrder` como si la respuesta precediera a la pregunta. También admitía órdenes negativos y podía no detectar IDs duplicados cuando una de las intervenciones era ambigua.
- **Cambios:** `character-dialogue-audit.ts` 0.2.0 exige orden seguro no negativo, valida `utteranceId` en todo el lote y distingue `answer-question-order-unresolved` de `answer-precedes-question`. La validación de participantes se mantiene independiente del orden.
- **Adaptador:** `character-dialogue-finding-adapter.ts` 0.2.0 convierte el empate en señal informativa de continuidad temporal con evidencia de ambas intervenciones.
- **Pruebas:** empate cronológico, orden negativo, colisión de ID ambiguo/respaldado y conversión editorial del nuevo motivo.
- **Límites:** no se infiere el punto de vista del lector ni se interpreta una revelación como error; `not-yet-known` puede describir precisamente una revelación intencional. El productor de anotaciones y la integración upstream siguen pendientes.
- **Validación:** pendiente de CI para typecheck, build, suite Área 3 e integraciones.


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


### 2026-11-30 — Conexión explícita de auditoría de perspectivas al executor
- Objetivo: hacer invocable una auditoría existente sin activar análisis automáticos ni duplicar extracción upstream.
- Problema: auditNarrativePerspectives y su adaptador editorial estaban exportados, pero la operación no estaba disponible en dispatcher/registro.
- Decisión: añadir narrative-perspective-audit; recibir anotaciones explícitas en options.events y snapshot mediante el resolver habitual. No consultar Área 2 porque falta el contrato semántico requerido.
- Archivos: src/literary-operation-dispatcher.ts, src/literary-handler-adapters.ts, tests/narrative-perspective-handler.test.mjs, docs/AUDITORIA_PERSPECTIVAS_NARRATIVAS.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md, BITACORA_DE_DESARROLLO.md y README.md.
- Implementación: valida eventos por el auditor; verifica evidencia exacta; devuelve partial al excluir eventos ambiguos o de orden indeterminado; separa warnings y omissions.
- Pruebas añadidas: cuatro casos mediante executor.
- Comandos locales: no ejecutados; CI validará el commit publicado.
- Resultado: pendiente de CI; no se declara typecheck/build/tests aprobados.
- Límites: no extrae perspectivas ni sustituye productor de Área 2; no modifica el manuscrito.
- Compatibilidad: contrato común 1.0.0 sin cambios; operación bajo solicitud explícita.

- Commit de implementación/documentación: ce9999c3d71b533be43e1fd12b0f1828819589f1. Corrección posterior del catálogo público de capacidades: 36d02b02481d36c63e3c01a17a2437612729e0fa.


### 2026-11-30 — Operación ejecutable para hilos narrativos abiertos
- Objetivo: conectar el adaptador editorial ya probado al executor sin volver a descubrir promesas, misterios, preguntas o conflictos.
- Contrato: operación `narrative-open-thread-findings`, con informe upstream explícito en `options.report` y snapshot resuelto por el anfitrión.
- Seguridad: evidencia validada por el adaptador contra proyecto/documento/revisión/offsets/extracto; salidas solo `candidate/unreviewed`; nunca inferir abandono por ausencia de cierre.
- Estado: `limit-reached` y evaluaciones omitidas se propagan como `partial`, con omisiones preservadas.
- Archivos: dispatcher, handlers, pruebas de integración, documentación del puente, estado, plan y README.
- Pruebas añadidas: ejecución normal; límite upstream; evidencia de revisión obsoleta; ausencia de DTO.
- Límite importante: el payload público actual de Carpeta 2 no declara el informe de hilos abiertos. El nuevo handler consume un DTO explícito y no afirma invocación automática del productor.
- Validación CI pendiente; no se declara build/typecheck/tests aprobados.


### 2026-11-30 — Corrección de expectativas obsoletas del catálogo
- El CI inicial del commit `9133720d5c585e643ce9b04e56142ddce4e0d7a3` confirmó typecheck correcto y detectó tres pruebas de regresión con expectativas antiguas de capacidades.
- Los tests enumeraban solo cuatro handlers previos y esperaban 28 IDs, sin contemplar las operaciones de perspectivas y hilos abiertos. No eran fallos de lógica del handler.
- Se actualizaron las listas a seis capacidades integradas y el total de IDs a 29.
- Reejecución CI y validación de integraciones pendientes.


- La segunda ejecución pasó 1.011 pruebas y dejó un único fallo en la expectativa de cardinalidad del catálogo: el total real era 30, no 29. Typecheck correcto; se corrigió el contador y se solicitó una nueva ejecución automática.


- CI Área 3 del commit `18f839413bde2019cae00a0308ce1177f652120d`: **success**, TypeScript/build y 1.012/1.012 pruebas, 0 fallos.
- Las matrices 2→3 y global del snapshot anterior `c178fd65` ejecutaron Área 1 631/631, Área 2 555/555 y E2E 21/21 (global), y las pruebas 2→3 15/15; fallaron solo porque Carpeta 3 aún esperaba 29 IDs en vez de 30. Se corrige la expectativa.
- El handler de hilos abiertos ahora comprueba cancelación mediante el contexto del executor antes de adaptar el informe. CI del nuevo snapshot pendiente.


### Evidencia de CI — operación de hilos abiertos

- Commit funcional y cancelación: `208a3eff23c38c0ca071acb288d39f03a58490d8`.
- Área 3 #46503173661: success, typecheck/build, 1.012/1.012 pruebas.
- Área 2→3 #46503173682: success, Área 2 555/555, Área 3 1.012/1.012, integración 15/15.
- Global 1→2→3 #46502907949: success en el snapshot `18f839413bde2019cae00a0308ce1177f652120d`, Área 1 631/631, Área 2 555/555, Área 3 1.012/1.012, E2E 21/21.
- La matriz global no se reejecutó tras el cambio aislado de cancelación del handler; el CI Área 3 y 2→3 sí lo validó.
- El adaptador continúa dependiendo de un informe upstream explícito: no se declara conexión automática desde el proveedor de Carpeta 2.


## 2026-11-30 — Orquestación explícita inicial de fuentes editoriales

**Objetivo:** cerrar la brecha entre los analizadores con adaptadores editoriales disponibles y el informe priorizado, sin activar operaciones no solicitadas ni fabricar hallazgos.

**Archivos modificados**
- `3/src/literary-operation-dispatcher.ts`
- `3/src/literary-handler-adapters.ts`
- `3/tests/literary-handler-adapters.test.mjs`
- `3/docs/ORQUESTACION_FUENTES_EDITORIALES.md`
- `3/PLAN_DE_TRABAJO.md`
- `3/ESTADO_Y_PROGRESO.md`
- `3/BITACORA_DE_DESARROLLO.md`
- `3/README.md`

**Decisiones**
- Se eligieron únicamente perspectivas y hilos abiertos porque ambos cuentan con adaptadores editoriales que producen hallazgos de la taxonomía común.
- No se convirtió directamente la salida de text-quality ni métricas de estilo en hallazgos: su semántica y contrato editorial requieren trabajo específico.
- Cada fuente conserva su propio `sourceId`, estado, advertencias, omisiones y limitaciones.
- La operación rechaza capacidades no admitidas y no utiliza fallback.

**Implementación**
- Nueva operación `editorial-analysis-workflow` con selección explícita de 1–2 fuentes.
- Ejecución secuencial con comprobaciones cooperativas de cancelación.
- Adaptación de perspectivas y reutilización del adaptador existente de hilos abiertos.
- Agregación y priorización reutilizando los módulos existentes.

**Pruebas**
- Se añadieron cuatro pruebas: ejecución combinada y evidencia; parcialidad upstream; rechazo de fuente duplicada/no admitida; cancelación.
- **Resultado de ejecución:** pendiente. Las pruebas no se han ejecutado en este entorno remoto de edición de repositorio.
- Typecheck/build/CI: pendiente; no se afirma que compilen.

**Límites y siguiente paso**
- El workflow todavía no orquesta text-quality, style-metrics ni los demás auditores.
- La confianza editorial sigue no calibrada.
- Validar este snapshot en CI y después incorporar fuentes de forma incremental, con adaptador tipado y pruebas por cada fuente.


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


## 2026-11-30 — Ampliación del workflow editorial con auditoría temporal

- **Objetivo:** conectar la auditoría temporal ya existente al flujo editorial compuesto, ampliando una fuente verificable sin duplicar descubrimiento ni alterar responsabilidades de otras áreas.
- **Archivos modificados:** `3/src/literary-handler-adapters.ts`, `3/tests/literary-handler-adapters.test.mjs`, `3/ESTADO_Y_PROGRESO.md`.
- **Documento técnico:** `3/docs/AMPLIACION_WORKFLOW_CRONOLOGIA.md`.
- **Implementación:** se añadió `narrative-timeline-audit` a las fuentes admitidas por `editorial-analysis-workflow`; se ejecuta con anotaciones explícitas en `options.events`, se adapta el informe a hallazgos editoriales y se conserva la procedencia. El máximo de fuentes declaradas por solicitud pasa de dos a tres.
- **Decisión:** reutilizar `auditNarrativeTimeline` y `adaptNarrativeTimelineReportToEditorialFindings`; no crear heurísticas nuevas para extraer fechas o eventos.
- **Salvaguardas:** inversiones de orden quedan como candidatos informativos; flashbacks y anticipaciones no se clasifican como contradicciones; eventos ambiguos generan parcialidad y omisiones.
- **Pruebas añadidas:** inversión temporal con evidencia UTF-16 exacta; evento ambiguo excluido con propagación de estado parcial.
- **Resultado de ejecución:** las pruebas se añadieron, pero no se ejecutaron localmente en esta sesión. Typecheck, build, suite completa y matrices CI quedan pendientes; no se declara validación.
- **Límites:** no se conectan otras fuentes hasta disponer de un adaptador tipado probado. No se modifica el manuscrito ni código fuera de `3/`.
- **Commit funcional publicado:** `170f203a92b6f35675e81271601cf0b4a2dc797e`.


## Seguimiento CI — workflow editorial con cronología — 2026-11-30

- Snapshot funcional: `170f203a92b6f35675e81271601cf0b4a2dc797e`.
- Área 3 Literary Analysis Quality: ejecución #46507509602, estado observado `queued` al registrar esta nota.
- Integración Área 2→3: ejecución #46507509609, estado observado `in_progress` al registrar esta nota.
- No se atribuye resultado de pruebas hasta que ambos workflows finalicen. La integración global 1→2→3 no se ha solicitado en este cambio.


## Validación final — ampliación cronológica del workflow editorial — 2026-11-30

- Commit funcional: `170f203a92b6f35675e81271601cf0b4a2dc797e`.
- Ajuste de prueba: `3fe28eccd604e2e629a3b2a4d4e3ffb626cf0ba9`; la expectativa valida `recommendation`, donde el adaptador explica la posibilidad de flashback, no `limitations`.
- CI Área 3 #46507619609: **success**, typecheck/build correctos y **1.022/1.022 pruebas** aprobadas.
- CI Área 2→3 #46507619913: **success**, Área 2 **562/562**, Área 3 **1.022/1.022**, integración E2E **15/15**.
- CI global #46507619617: **success**, Área 1 **662/662**, Área 2 **562/562**, Área 3 **1.022/1.022**, integración E2E **21/21**; typecheck/build de las tres áreas aprobados.
- Estado: ampliación implementada y validada en el snapshot corregido.


## 2026-11-30 — Workflow editorial: referencias pronominales y descriptivas

- **Objetivo:** cerrar dos brechas de composición ya identificadas en `MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md`: convertir los pipelines pronominal y descriptivo existentes en fuentes ejecutables del workflow editorial, sin duplicar descubrimiento.
- **Archivos de código:** `3/src/literary-handler-adapters.ts`, `3/tests/literary-handler-adapters.test.mjs`.
- **Implementación pronominal:** composición de `adaptNarrativePronounAntecedents` con `adaptPronounAntecedentReportToEditorialFindings`; se preservan todos los candidatos y las evidencias del pronombre y antecedentes.
- **Implementación descriptiva:** composición de `adaptNarrativeDescriptiveReferences` con `adaptNarrativeDescriptiveReferencesToEditorialFindings`; se exigen los snapshots históricos exactos para validar las evidencias de perfiles aprobados y se preserva `relatedEvidence`.
- **Workflow:** dos nuevas operaciones fuente internas, admitidas solo cuando aparecen explícitamente en `options.sourceRequests`; el límite máximo se eleva de tres a cinco fuentes. Se conserva la prohibición de repetir una operación dentro de la misma solicitud.
- **Pruebas:** cuatro nuevas pruebas de integración del executor: candidatos pronominales ambiguos, referencias descriptivas con dos snapshots históricos, rechazo por snapshot histórico ausente y propagación de estado parcial.
- **Decisiones:** no crear detectores pronominales/descriptivos; no confirmar identidades; no elegir antecedentes; no fabricar snapshots históricos. Los hallazgos siguen `candidate/unreviewed`.
- **Validación:** pendiente de CI sobre el snapshot publicado. No se declara typecheck, build ni suite aprobados antes de que GitHub Actions termine.
- **Próximo paso:** revisar el resultado CI y después estudiar la siguiente fuente ya tipada, sin ampliar el catálogo público por simple conveniencia.

## 2026-11-30 — Integración explícita de causalidad narrativa

**Objetivo:** conectar la auditoría causal ya implementada al workflow editorial sin duplicar el analizador.

**Archivos:** `src/literary-handler-adapters.ts`, `tests/literary-handler-adapters.test.mjs`, `docs/WORKFLOW_CAUSALIDAD_NARRATIVA.md`, `README.md`, `ESTADO_Y_PROGRESO.md` y `PLAN_DE_TRABAJO.md`.

**Decisiones:** reutilizar `auditNarrativeCausality` y `adaptNarrativeCausalityReportToEditorialFindings`; exigir cobertura, eventos y vínculos explícitos; correlación no equivale a causalidad; ausencia de causa solo se evalúa con cobertura completa. Los hallazgos siguen sin revisar.

**Pruebas añadidas:** vínculo temporal invertido con evidencia de ambos eventos y del vínculo; propagación parcial por evento ambiguo; rechazo de entrada incompleta.

**Validación:** CI pendiente de ejecución; no se afirma typecheck, build ni suite aprobados. No se modificaron archivos fuera de `3/`.

## Validación CI — workflow causal explícito — commit funcional d0236087aa76fe46d119d8c7b271789d8abb47cf

- Área 3 #46511713264: **success**; typecheck/build y **1.030/1.030 pruebas**, 0 fallos.
- Integración Área 2→3 #46511713272: **success**; Área 2 **574/574**, Área 3 **1.030/1.030** e integración **15/15**.
- Integración global #46511713045: **failure externo al alcance de Área 3**. Typecheck/build de las tres áreas completados; Área 2 **574/574**, Área 3 **1.030/1.030** y E2E **21/21**. Área 1 falló en dos expectativas de mensajes: `1/tests/language-catalog.test.mjs:218` (espera la frase “no se afirma validez IANA”) y `1/tests/language-segmenter.test.mjs:104` (espera “exclusivamente privada”). No se modificó Área 1 por la regla de propiedad de carpeta.
- **Resultado:** la capacidad causal y la integración 2→3 están validadas; la matriz global queda parcialmente bloqueada por dos pruebas ajenas. No se presenta el workflow integral como verde.

## 2026-11-30 — Progresión de relaciones de personajes en workflow

**Implementación:** handler interno `character-relationship-findings` en `src/literary-handler-adapters.ts`, siete fuentes máximas, adaptación a hallazgos editoriales y propagación de parcialidad. Se reutilizan `auditCharacterRelationshipProgression` y `adaptCharacterRelationshipReportToEditorialFindings`; no se duplica el auditor.

**Pruebas:** transición entre amistad y enemistad con evidencia de ambos eventos; exclusión parcial por evento ambiguo; rechazo de evento incompleto.

**Decisiones:** cada perspectiva es independiente; no se infiere reciprocidad ni se declara un cambio como error. El host debe proporcionar el DTO explícito. La conexión automática a Área 2 permanece pendiente.

**Validación:** pendiente de CI; no se declara typecheck/build/tests aprobados hasta obtener resultados reales.

## Validación CI — relaciones de personajes — commit funcional 693e70b711e0ab1622d70e31840340cb6ac19d3d

- Área 3 #46514810438: **success**; typecheck/build y **1.033/1.033 pruebas**, 0 fallos.
- Integración Área 2→3 #46514810543: **success**; Área 2 **587/587**, Área 3 **1.033/1.033**, integración real **15/15**.
- Integración global #46514810462: **success**; Área 1 **687/687**, Área 2 **587/587**, Área 3 **1.033/1.033**, E2E **21/21**. Typecheck/build de las tres áreas aprobados.
- El avance queda validado en el commit funcional indicado. Los productores upstream de relaciones siguen sin conexión automática; el host debe enviar eventos explícitos.


## 2026-11-30 — Conexión de coherencia narrativa global al executor

**Objetivo:** habilitar la auditoría global existente en el registro snapshot-first, sin duplicar el algoritmo ni convertir candidatos pendientes en hechos.

**Archivos de código:** `src/literary-handler-adapters.ts`; pruebas en `tests/literary-handler-adapters.test.mjs`, `tests/literary-quality-adapter.test.mjs` y `tests/text-quality.test.mjs`.

**Implementación:** nuevo handler `narrative-global-coherence-audit`. Consume únicamente `options.observations` y `options.links` explícitos y el snapshot único resuelto por el executor. Reutiliza `auditNarrativeGlobalCoherence`; propaga `partial` si se excluyen elementos ambiguos. Se anuncia como novena capacidad ejecutable.

**Pruebas:** contradicción entre auditorías con vínculo `contradicts`; exclusión de observación ambigua sin señal de contradicción; rechazo de opciones incompletas. Se verifica que las evidencias de salida correspondan al texto exacto.

**Decisiones y límites:** no se amplía `editorial-analysis-workflow`, porque sus hallazgos permanecen `candidate/unreviewed` y el adaptador global exige una decisión de revisión explícita. Tampoco se crean relaciones automáticamente ni se afirma transporte upstream desde Área 2. La integración con el anfitrión queda explícita y pendiente.

**Validación:** pendiente de CI. No se afirma typecheck, build ni suite aprobados hasta revisar los resultados reales.


## Validación CI — coherencia narrativa global — 2026-11-30

Commit funcional: `9efa7484b3b171b74f6f32acd687d78e280ac021`.

- Área 3 #46520879992: **success**; typecheck/build y **1.036/1.036 pruebas**, 0 fallos.
- Integración Área 2→3 #46520880070: **success**; Área 2 **587/587**, Área 3 **1.036/1.036**, integración específica **15/15**.
- Integración global #46520880010: **success**; Área 1 **710/710**, Área 2 **587/587**, Área 3 **1.036/1.036**, E2E **21/21**. Typecheck/build de las tres áreas aprobados.
- Esta validación corresponde al snapshot del commit funcional indicado; no se extrapola a commits posteriores de otras áreas.


## Nota de matriz global posterior — 2026-11-30

La validación funcional del commit 9efa7484 permanece verde en sus tres workflows. Una ejecución posterior sobre el commit documental e5dbdb24 (workflow global #46521430818) falló fuera de Carpeta 3, en 1/tests/format-capability-matrix.test.mjs:79: la aserción de Área 1 compara con una expresión regular sensible a mayúsculas (/no existe una firma binaria fiable/u) mientras el mensaje comienza con "No existe...". Área 3 volvió a aprobar 1.036/1.036 y la integración 2→3 aprobó 587/587 + 1.036/1.036 + 15/15. El commit posterior de Área 1 #46521507984 conserva el fallo de esa misma aserción. No se modifica Área 1 por la regla de propiedad; la matriz global del HEAD posterior queda pendiente de que su responsable corrija y repita la prueba.


## Recuperación de matriz global posterior — 2026-11-30

Tras las correcciones de pruebas de ING-001A en Área 1, la matriz volvió a quedar verde en el snapshot funcional/documental `2946e745e15fb6b8474e20464ca913b4b1a3cae6`:
- Área 3 #46521902056: **success**, typecheck/build y 1.036/1.036 pruebas.
- Área 2→3 #46521902112: **success**, Área 2 587/587, Área 3 1.036/1.036, integración 15/15.
- Global #46521902057: **success**, Área 1 745/745, Área 2 587/587, Área 3 1.036/1.036, E2E 21/21.
- La falla temporal anterior quedó resuelta por los cambios de Área 1; Carpeta 3 no alteró archivos ajenos ni necesitó cambios de código adicionales.


## 2026-11-30 — Contrato versionado anfitrión→Área 3 para coherencia global

**Objetivo:** eliminar la entrada informal de listas sueltas y formalizar el transporte de observaciones/enlaces globales sin declarar falsamente un productor de Área 2.

**Implementación:**
- Nuevo `src/narrative-global-coherence-transport.ts`: DTO `1.0.0`, productor `literary-host`, `producerId`, identidad de proyecto/documento/revisión, observaciones y enlaces.
- El adaptador valida el sobre y límites (10.000 observaciones; 20.000 enlaces). El auditor sigue siendo responsable de validar semántica, estados, referencias y evidencia exacta.
- `narrative-global-coherence-audit` consume `options.globalCoherence` y devuelve la versión y el productor para trazabilidad.
- Se exportó el contrato desde `src/index.ts`; se retiró el consumo directo de `options.observations/options.links`.

**Pruebas añadidas:** versión y forma del DTO; productor incorrecto; producerId vacío/excesivo; identidad de proyecto/documento/revisión; arrays ausentes/excesivos; ejecución positiva con procedencia; rechazo de revisión distinta. Las pruebas previas de contradicción explícita y parcialidad se migraron al sobre versionado.

**Decisión:** el productor se identifica como `literary-host`, no Área 2, porque el grafo global combina resultados de auditorías distintas y relaciones revisadas; no hay evidencia de un DTO equivalente emitido por Área 2. No se promueven candidatos editoriales ni se infieren relaciones.

**Validación:** pendiente de CI. No se declara typecheck/build/suite aprobados hasta inspeccionar los workflows.


## Validación CI del DTO versionado — commit funcional `e7903e2229c07fac1022dabd1689e26fc5701af4`, correcciones de pruebas `a3afba2b465269067a36e70632d0019e023c7c51`

- Área 3 #46526743950: **success**, typecheck/build y **1.046/1.046 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46526743886: **success**, **15/15 pruebas** de integración, 0 fallos.
- Integración global #46526743912: **success**, suite de Área 3 **1.046/1.046** y E2E **21/21**, 0 fallos; build/contratos compartidos aprobados.
- Primera ejecución del código #46526547086 detectó dos defectos de expectativas de test, no del contrato: el test de transporte ausente había construido un DTO vacío válido y las aserciones de límites esperaban separadores de millares distintos al mensaje. Se corrigieron en `a3afba2b` y se repitieron las tres puertas; todas quedaron verdes.


## 2026-11-30 — Integración de continuidad de objetos con el reporte editorial

**Objetivo:** cerrar una brecha de composición entre un auditor narrativo ya implementado y los mecanismos comunes de consolidación/priorización, sin duplicar el análisis de objetos ni reextraer eventos.

**Auditoría previa:** se verificó que `narrative-object-continuity-audit`, `narrative-object-event-batch-adapter`, `narrative-object-finding-adapter`, `editorial-finding-batch` y `editorial-finding-report` ya existen. Por ello no se creó un nuevo auditor ni otro conversor. El cambio se limita a una prueba de integración entre módulos existentes.

**Archivo creado:** `tests/editorial-object-continuity-report.integration.test.mjs`.

**Implementación verificada por la prueba:**
- El lote 0.1.0 se valida contra proyecto, documento y revisión del snapshot.
- El adaptador existente produce hallazgos editoriales y el agregador conserva la procedencia por fuente.
- El informe priorizado mantiene ambas evidencias, el estado `candidate/unreviewed` y la prioridad basada en la gravedad declarada (sin calibrar confianza).
- Eventos ambiguos propagan parcialidad hasta el informe sin inventar hallazgos.
- Evidencia anclada a otra revisión se rechaza.

**Decisiones:** no se modificó el contrato compartido 1.0.0, no se alteraron las carpetas 1 o 2 y no se conectó un productor upstream ficticio. El flujo requiere que el anfitrión entregue el DTO versionado.

**Validación:** pendiente de CI para el commit de esta tanda. La prueba está escrita, pero no se afirma que haya pasado hasta disponer del resultado del workflow.

**Commit de prueba:** `b7ab48e7b0d3f38e6864a91032e107aec98a89a7`.


## 2026-11-30 — Progresión de relaciones conectada al informe editorial

**Motivo:** la auditoría de relaciones y su adaptador editorial existían y estaban exportados, pero la prueba de composición de informes de personajes no cubría esta fuente. Se añadió una prueba específica en vez de crear otro auditor o alterar el contrato compartido.

**Archivo creado:** `tests/character-relationship-editorial-report.integration.test.mjs`.

**Ruta verificada por el test:**
- `auditCharacterRelationshipProgression` agrupa eventos por relación, perspectiva y línea temporal.
- `adaptCharacterRelationshipReportToEditorialFindings` convierte únicamente transiciones anotadas y conserva ambas evidencias.
- `aggregateEditorialFindingBatches` conserva procedencia y limitaciones.
- `createPrioritizedEditorialReport` expone el resultado sin promover candidatos automáticamente.

**Casos:** cambio explícito de categoría; exclusión de evento ambiguo; empate cronológico que impide ordenar una transición. Se comprueba que no se infiere reciprocidad ni se modifica el manuscrito.

**Decisión:** la fuente requiere IDs de relación, personaje observador, otro personaje, línea temporal y orden aportados explícitamente. No se derivan estos campos del texto ni se atribuye a Área 2 un productor no demostrado.

**Validación:** CI pendiente para el commit `83f0b01996c85bebea3abcd05bd298c67f166f88`.


**Ajuste de precisión de la prueba:** la limitación de los eventos ambiguos se consulta en `report.sources[].limitations`, que es donde el contrato de informe conserva las limitaciones de cada fuente. Se corrigió la aserción para verificar la ubicación contractual exacta. Commit: `17889d9a0f2c8bf5de49751dff66f4d5c1f3b5cb`.


## 2026-11-30 — Integración de fuentes de arco de personaje

**Objetivo:** ampliar la composición editorial de los arcos de personaje sin replicar los auditores de motivación, objetivos/decisiones o agencia que ya existían.

**Archivo creado:** `tests/character-arc-editorial-report.integration.test.mjs`.

**Composición cubierta:** `adaptCharacterMotivationReportToEditorialFindings`, `adaptCharacterGoalDecisionReportToEditorialFindings` y `adaptCharacterNarrativeAgencyReportToEditorialFindings` alimentan `aggregateEditorialFindingBatches`; el resultado se convierte con `createPrioritizedEditorialReport`.

**Aceptación:** se conservan IDs de fuente, evidencias exactas, limitaciones, estado candidato sin revisión y confianza no calibrada. La segunda prueba mezcla una fuente parcial (transición desconocida) con otra completa y comprueba que el lote/informe es parcial, el aviso no se pierde y el hallazgo válido permanece visible.

**Límite:** esto verifica composición de adaptadores con reportes estructurados explícitos; no demuestra que el texto libre produzca automáticamente anotaciones de motivación, objetivos, decisiones o expectativas de agencia.

**Validación:** pendiente de CI para commit `fa7b5705995c068e0dea16f14a05e868bc60ff0a`.


### Incidencia y corrección — fixture de objetivo/decisión

La primera CI del test de arcos falló en la expectativa de lote completo. La inspección del log señaló que el lote era parcial. La causa se localizó en el dato de prueba: el contrato del adaptador de objetivos/decisiones exige que el número de identificadores relacionados coincida con el número de evidencias; el fixture proporcionaba dos IDs y una evidencia. Se corrigió el fixture a un único ID. No se relajó ni modificó la validación del producto. La nueva ejecución de CI debe confirmar el arreglo.


### Segunda corrección de integración de arcos — orden priorizado

La siguiente ejecución superó la validación de cardinalidad y confirmó `batch.status = complete` y `report.status = complete`, pero falló una aserción de orden. La prueba confundía el orden de las fuentes con el orden de prioridad de los hallazgos. Se actualizó la expectativa de `report.items` a la secuencia que produce el priorizador y se mantuvo intacta la comprobación independiente de `report.sources`. No se cambió el comportamiento del priorizador.


## 2026-11-30 — Composición de diálogo y memoria en el informe editorial

**Objetivo:** completar la conexión de dos fuentes ya implementadas al flujo editorial común, reutilizando auditorías y adaptadores sin duplicar lógica.

**Archivo creado:** `tests/character-dialogue-memory-editorial-report.integration.test.mjs`.

**Secuencia ejercitada:** `auditCharacterDialogue` y `auditCharacterMemoryContinuity` → adaptadores de hallazgos editoriales → `aggregateEditorialFindingBatches` → `createPrioritizedEditorialReport`.

**Caso completo:** una respuesta anotada antes de la pregunta enlazada y un uso de recuerdo anterior a su formación posterior producen hallazgos candidatos. Se comprueba la conservación de las dos evidencias de cada hallazgo, las fuentes diferenciadas, limitaciones y confianza no calibrada.

**Caso parcial:** se añade una razón no reconocida al reporte de diálogo. El adaptador omite únicamente esa señal, declara la fuente parcial y conserva la señal válida. El agregador propaga estado y advertencia; el hallazgo de memoria de la otra fuente permanece visible.

**Decisiones de alcance:** no se modifica código de producción ni se crea extracción semántica. Los datos de entrada siguen siendo anotaciones explícitas; la evidencia se valida contra el snapshot exacto. Las salidas permanecen candidate/unreviewed.

**Validación:** commit funcional `f11ec5d923336b123f4e2dbccd9228c83f801476`; CI posterior a la integración pendiente.


### Resultado de CI — integración editorial de diálogo y memoria

Para el snapshot `b29256bcb5d6b79f6068ff92a2992af7fca5c388`, el workflow de Área 3 #46537191214 terminó en **success**: typecheck y build correctos, **1056 pruebas aprobadas, 0 fallos y 0 omitidas**. La nueva prueba integrada quedó incluida en la suite. En el momento de registrar este resultado, integración 2→3 #46537191201 y matriz global 1→2→3 #46537191242 seguían en ejecución; se deja explícita esa condición y no se anticipa su resultado.


## 2026-11-30 — Composición de conocimiento epistemológico en el informe

**Objetivo:** conectar la fuente de conocimiento de personajes al flujo editorial común sin duplicar la auditoría ni convertir las señales en hechos confirmados.

**Archivo creado:** `tests/character-knowledge-editorial-report.integration.test.mjs`.

**Recorrido:** `auditCharacterKnowledgeProgression` → `adaptCharacterKnowledgeReportToEditorialFindings` → `aggregateEditorialFindingBatches` → `createPrioritizedEditorialReport`.

**Cobertura:** evento de uso anterior a la primera adquisición registrada, evidencia primaria y relacionada, procedencia, estado candidate/unreviewed y confianza no calibrada. El segundo caso introduce una razón no admitida y verifica omisión controlada, estado parcial y conservación de la señal válida.

**Límite y decisión:** el test valida la composición de funciones ya existentes en el paquete. No añade la fuente al dispatcher del workflow ejecutable. Para ello se debe revisar antes el contrato de solicitud, la propiedad de las anotaciones upstream y la cobertura de integración cruzada. No se marca NAR-015 como completo.

**Validación:** commit funcional `038eaebad1218b746c813229eec95dd215790e98`; CI pendiente.


### Resultado CI e incidencia cruzada — conocimiento de personajes

En el commit funcional `038eaebad1218b746c813229eec95dd215790e98`, Área 3 finalizó en **success** (#46537860675): typecheck/build y **1058/1058 pruebas** aprobadas. La integración 2→3 (#46537860383) y la global (#46537860384) fallaron por dos pruebas de Área 2, no relacionadas con los cambios de Área 3: el puerto de almacenamiento no rechazó el token obsoleto como esperaba la prueba y la lectura desde un cliente independiente devolvió campos distintos al contrato. Área 2 registró 636/638; las 15 pruebas E2E de integración pasaron y Área 3 registró 1058/1058. Se registra como bloqueo externo de propiedad de Área 2; no se modifica esa carpeta ni se declara verde la validación cruzada.


## 2026-11-30 — Composición de acciones y repercusiones

**Archivo creado:** `tests/character-action-consequence-editorial-report.integration.test.mjs`.

Se conectan `auditCharacterActionsAgainstMotivations` y `auditCharacterConsequencePropagation` con sus adaptadores editoriales, `aggregateEditorialFindingBatches` y `createPrioritizedEditorialReport`. El fixture contiene una acción enlazada a una motivación y un impacto que referencia un progenitor no disponible. Cada fuente conserva su evidencia y procedencia independiente.

La aceptación exige resultados candidate/unreviewed y confianza no calibrada. La señal de consecuencia solo refleja la anotación estructural de una referencia faltante; no prueba causalidad ni que la cadena narrativa sea incorrecta.

**Validación:** commit funcional `cf8d506ea6de6bce6d659bf080d8c400dfb511bb`; CI pendiente.


### Resultado CI — acciones y consecuencias

Para el commit `cf8d506ea6de6bce6d659bf080d8c400dfb511bb`, Área 3 (#46538276950) terminó en **success**: typecheck/build y **1059/1059 pruebas aprobadas**, sin fallos ni omisiones. Las puertas de integración Área 2→3 (#46538277003) y global 1→2→3 (#46538276991) también finalizaron en **success**. El bloqueo de dos pruebas de almacenamiento observado en una ejecución anterior de Área 2 no se reprodujo en este snapshot; se conserva la nota histórica para trazabilidad.


## 2026-11-30 — Composición editorial de conflictos e identidad en evolución

**Archivo creado:** `tests/character-conflict-development-editorial-report.integration.test.mjs`.

**Recorrido:** `auditCharacterConflictInteractions` y `auditCharacterDevelopment` → adaptadores editoriales respectivos → `aggregateEditorialFindingBatches` → `createPrioritizedEditorialReport`.

El caso completo usa un evento de resolución y una interacción posterior enlazada, además de dos eventos cronológicos del mismo aspecto de personaje. Se verifican evidencias, procedencia, limitaciones y estado candidato pendiente de revisión. El caso parcial añade una razón de desarrollo no registrada y comprueba que la señal válida y la otra fuente sobreviven.

**Decisiones de alcance:** no se cambian auditores ni adaptadores de producción. La prueba no convierte la secuencia posterior a una resolución en defecto confirmado: puede representar reapertura o anotación imprecisa. Los aspectos de personaje son etiquetas narrativas, no diagnósticos. No se declara que ambas fuentes estén ya despachadas por el workflow principal.

**Validación:** commit funcional `61547397fbd562dd0b5044742c819a4f282dc3e8`; CI pendiente.


### Resultado CI — composición conflicto/desarrollo

Para el commit funcional `61547397fbd562dd0b5044742c819a4f282dc3e8`, el workflow Área 3 #46538803662 finalizó en **success**: TypeScript y build correctos, **1061/1061 pruebas aprobadas**, sin fallos ni omisiones. Las puertas Área 2→3 #46538803609 y global 1→2→3 #46538803578 seguían en ejecución al registrar esta nota; su resultado queda pendiente de consulta.


La consulta posterior confirmó que Área 2→3 #46538803609 y la matriz global 1→2→3 #46538803578 también terminaron en **success**. Por tanto, la composición funcional conflicto/desarrollo cuenta con validación de Área 3 y de ambas puertas cruzadas.


## 2026-11-30 — Registro real de fuentes de conflicto y desarrollo

**Cambio:** `literary-handler-adapters.ts` incorpora dos operaciones fuente al workflow editorial: `character-conflict-interaction-audit` y `character-development-audit`. El workflow sigue siendo opt-in: solo ejecuta fuentes declaradas en `sourceRequests`, con anotaciones explícitas. El límite de fuentes sube de 7 a 9.

**Prueba:** `character-conflict-development-workflow.integration.test.mjs` utiliza `createLiteraryOperationExecutor` y `createSnapshotLiteraryHandlerRegistry`, con cobertura completa y parcial. Verifica dos hallazgos candidate/unreviewed, confianza no calibrada y propagación de omisiones por fuente.

**Límite:** la integración no extrae participantes, interacciones, aspectos ni cronología desde prosa. Se consumen DTOs anotados con evidencia de snapshot. CI pendiente de confirmación.


### Validación de la ruta real del workflow

El commit funcional `91f62afb08492c1f2bb3da5f69a96db422898966` pasó Área 3 #46539596254 (**1063/1063**, sin fallos ni omisiones), Área 2→3 #46539596194 y la integración global 1→2→3 #46539596459. Las tres ejecuciones concluyeron en **success**. Las actualizaciones documentales posteriores se registran aparte y no alteran esta referencia de validación funcional.


## 2026-11-30 — Acciones y propagación de consecuencias conectadas al workflow

**Operaciones fuente:** `character-action-audit` (`options.references`) y `character-consequence-propagation-audit` (`options.impacts`). Se ejecutan mediante sus auditorías y adaptadores existentes, sin duplicar lógica. El workflow admite hasta once fuentes expresamente solicitadas.

**Pruebas:** `character-action-consequence-workflow.integration.test.mjs` recorre el executor/registro reales. El caso completo produce un hallazgo por fuente; el caso parcial añade una acción ambigua y comprueba que la fuente de consecuencias conserva su hallazgo y estado completo.

**Límites:** las relaciones de motivación, causalidad y repercusión proceden de anotaciones estructuradas. No se infieren desde prosa. CI pendiente.


### Validación CI — acciones y consecuencias

El commit funcional `241e9443776bd20fd5d174a68d12310e013d409f` pasó typecheck/build y **1065/1065 pruebas** en Área 3 #46540010776; las puertas Área 2→3 #46540010826 y global 1→2→3 #46540010840 también concluyeron en **success**. No hubo fallos ni pruebas omitidas.


## 2026-11-30 — Registro de agencia narrativa y motivación en el dispatcher

**Operaciones nuevas:** `character-narrative-agency-audit` y `character-motivation-audit`. La primera requiere eventos anotados y cobertura declarada; la segunda referencias de fases de motivación anotadas. Ambas reutilizan auditoría y adaptador existentes y publican hallazgos candidate/unreviewed al agregador.

**Prueba:** `character-agency-motivation-workflow.integration.test.mjs` ejecuta el executor y registro snapshot reales. Verifica hallazgos para ambas fuentes y que cobertura parcial de agencia no descarte el hallazgo completo de motivación.

**Cautela:** no se infieren roles, agencia ni motivaciones desde prosa. CI de este commit pendiente. Las puertas cruzadas del commit previo fallaron por errores TS en `narrative-object-event-graph.ts`, ajenos a este cambio; no se atribuyen al nuevo código sin evidencia.


### Resultado de CI y corrección de prueba — agencia/motivación

La primera suite detectó que la auditoría de agencia genera tres hallazgos válidos en el caso completo y dos en el caso parcial, no uno por fuente. Se corrigieron las cardinalidades esperadas sin debilitar las verificaciones de procedencia. En el commit `8ba3105dc7cec9a8f4a3d54fbceb8469f7aa8b67`, Área 3 #46541022117 pasó typecheck/build y **1067/1067** pruebas.

Área 2→3 #46541022084 sigue fallando en 14 pruebas externas a estos módulos (contratos/versiones de handlers y event graph, entre otras); las pruebas de Área 3 ejecutadas dentro de ese job informan cero fallos. La matriz global #46541022126 estaba en curso.


## 2026-11-30 — Objetivos, decisiones y consecuencias registrados en dispatcher

**Operación nueva:** `character-goal-decision-audit`, con payload obligatorio de cobertura y tres colecciones anotadas (`goals`, `decisions`, `consequences`). Reutiliza la auditoría y adaptador de hallazgos ya existentes, sin duplicar su lógica.

**Prueba:** `character-goal-decision-workflow.integration.test.mjs` ejecuta el executor/registro reales y verifica estados candidate/unreviewed y propagación de cobertura parcial.

**Alcance:** el vínculo entre objetivo, decisión y consecuencia es dato estructurado de entrada; no se infiere intención ni causalidad desde el texto. CI pendiente.


### CI — objetivo/decisión

La integración de `character-goal-decision-audit` pasó typecheck/build y **1069/1069 pruebas de Área 3** en #46541479439. La puerta Área 2→3 #46541479405 conserva dos fallos de planificación de object-action/object-event graph, ajenos a esta fuente; la matriz global #46541479432 sigue en ejecución al registrar la nota.


## 2026-11-30 — Integración ejecutable de memoria y conocimiento

**Operaciones:** `character-memory-audit` y `character-knowledge-audit`. Cada una consume `options.events` explícitos y ejecuta el auditor y adaptador dedicados antes de publicar los hallazgos en el lote editorial común.

**Prueba:** `character-memory-knowledge-workflow.integration.test.mjs` usa `createLiteraryOperationExecutor` y `createSnapshotLiteraryHandlerRegistry`; valida dos hallazgos candidate/unreviewed y que eventos ambiguos de memoria marcan el lote parcial sin perder la fuente completa de conocimiento.

**Límites:** no se infieren recuerdos, conocimiento, verdad, engaño ni estados psicológicos. CI pendiente.


## 2026-11-30 — Inventario de adaptadores y pruebas de memoria/conocimiento

Se añadió `docs/MATRIZ_COBERTURA_ADAPTADORES_EDITORIALES.md`. La inspección de árbol confirma 27 adaptadores y 27 pruebas unitarias homónimas. Dieciséis están registrados como fuentes ejecutables del workflow; once aún no lo están. La matriz distingue las integraciones locales del executor real para no presentar una prueba de agregación como integración completa.

Área 3 validó memoria/conocimiento con typecheck/build y **1071/1071 pruebas** (#46542034265); Área 2→3 pasó (#46542060918). La puerta global (#46542060959) conserva un fallo en la prueba de fixture IANA del Área 1, fuera del alcance de esta carpeta. El workflow de la nueva matriz documental sigue pendiente.


## 2026-11-30 — Fuente ejecutable de diálogo de personajes

Se registró `character-dialogue-audit` en `editorial-analysis-workflow`, consumiendo `options.events` explícitos y reutilizando auditor/adaptador ya existentes. La prueba `character-dialogue-workflow.integration.test.mjs` usa executor y registro snapshot reales; comprueba el hallazgo candidato y la propagación parcial al excluir una intervención ambigua.

La matriz `docs/MATRIZ_COBERTURA_ADAPTADORES_EDITORIALES.md` queda en 17 fuentes ejecutables y 10 adaptadores restantes sin fuente en workflow. CI pendiente.


## 2026-11-30 — Fuentes de flujo conversacional y calidad del diálogo

Se añadieron `conversation-flow-audit` y `dialogue-quality-audit` al workflow. Consumen turnos/intervenciones explícitos, con umbrales opcionales delegados a los auditores existentes. La integración no evalúa intención ni calidad literaria como verdad automática y conserva la omisión de similitud de voz sin evidencia localizable.

La prueba `conversation-flow-dialogue-quality-workflow.integration.test.mjs` verifica las dos fuentes mediante executor y registro snapshot reales, así como la propagación parcial de turnos ambiguos. Cobertura actual: 19 fuentes ejecutables y ocho adaptadores aún fuera del workflow. CI pendiente.


## 2026-11-30 — Integración de dependencias de contexto

Se incorporó `narrative-context-gap-audit` al dispatcher, consumiendo `options.dependencies` estructurados y reutilizando auditor/adaptador existentes. La fuente distingue datos marcados como missing, introducidos tarde o retenidos intencionalmente; unknown no se convierte en ausencia. La prueba `narrative-context-gap-workflow.integration.test.mjs` ejecuta executor/registro reales y comprueba la propagación parcial de dependencias ambiguas.

Matriz actualizada: veinte fuentes ejecutables, siete adaptadores sin fuente en workflow. CI pendiente.


## 2026-11-30 — CI verde para workflow de veinte fuentes

Validado el snapshot con flujo conversacional, calidad del diálogo y dependencias de contexto: Área 3 #46543016040, **1077/1077**; Área 2→3 #46543016041, **656/656**; y global 1→2→3 #46543016127, success con suites 861/861, 656/656, 1077/1077 y 21/21. TypeScript/build de Área 3 correctos y sin pruebas omitidas.

La inspección de árbol confirma 27 adaptadores/27 pruebas unitarias, veinte operaciones del workflow y ocho archivos de integración que cubren las fuentes en grupos. Se corrigió el recuento de pruebas en la matriz para que no confunda archivos de prueba con fuentes cubiertas.


## 2026-11-30 — Directriz rectora: obtención de datos en 30 idiomas antes de interpretación

**Objetivo:** registrar una instrucción persistente para todas las sesiones futuras de Carpeta 3, con el catálogo exacto de 30 idiomas indicado por el usuario y una secuencia de trabajo no negociable.

**Decisión:** priorizar Fase A (obtención y preservación verificable de datos en inglés, chino mandarín, español, francés, alemán, ruso, japonés, portugués, italiano, árabe, coreano, neerlandés, hindi, bengalí, urdu, turco, polaco, sueco, persa/farsi, indonesio, vietnamita, griego, hebreo, ucraniano, rumano, checo, tailandés, danés, noruego y tamil) antes de Fase B (interpretación lingüística y narrativa correcta de los datos en esos mismos 30 idiomas).

**Archivos documentales:** se crea `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md`; se actualizan `INSTRUCCIONES_IA.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`, `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` y `docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md`.

**Responsabilidades:** Carpeta 3 valida e integra por contratos; no duplica la ingesta de Área 1 ni la propiedad del grafo narrativo de Área 2, y no modifica archivos fuera de `3/`.

**Pruebas/validación:** cambio exclusivamente documental; no se ejecutaron typecheck, build ni tests. No se declara implementación multilingüe nueva ni cobertura 30/30. La Puerta A queda ABIERTA/NO ACREDITADA y la Puerta B BLOQUEADA hasta A.

**Límites y continuación:** la siguiente sesión debe leer la directriz, auditar el primer pendiente real de obtención en la matriz y trabajar en él con código/fixtures/pruebas cuando corresponda. No dedicar prioridad a tareas secundarias mientras la Fase A siga abierta.

## 2026-11-30 — Correcciones guiadas por CI en la ampliación multilingüe

CI de Área 3 detectó que dos mapas de reglas específicas de idioma estaban tipados como `Record<EngineLanguage, ...>` aunque solo contenían reglas para español, portugués, inglés y `und`. Se cambiaron a mapas parciales y se usa abstención cuando una regla no existe para el idioma. Typecheck pasó en CI #46544661826; la suite registró 1081/1082 aprobadas y falló un test heredado que esperaba que francés fuera inválido. Se corrigió la expectativa a `xx` en `6eb4bc75ff9c12e9899f9c6241e02bec9dc6dbf5`. Se añadieron smoke tests para los 30 códigos en el consumidor y text-quality, sin afirmar calidad lingüística.

La integración Área 2→3 falló en CI #46544661892 por `2/src/narrative-graph-envelope.ts:717`: `readonly JsonValue[]` no asignable a `JsonValue`. Es un error externo al alcance de Área 3; se registra para coordinación y no se modifica el archivo ajeno. La CI del commit de corrección debe confirmar la suite final.

Se crea `docs/PROPUESTA_CONTRATO_MULTILINGUE_30_IDIOMAS.md` para una futura actualización coordinada de contrato; no se cambió el contrato común ni las Áreas 1/2.

## 2026-11-30 — Prueba E2E real de lector TXT para los 30 idiomas

Se creó `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs`. Los 30 fixtures pasan por `readTextDocument`, `segmentTextDocument` y `buildCanonicalTextDocumentModel` de Área 1; se verifica reconstrucción exacta, cobertura, longitud UTF-16, mapeo byte↔UTF-16 y recepción en el resolver de snapshots de Área 3. Un segundo caso prueba escrituras mixtas, marca combinante, emoji y ZWJ.

**CI:** Área 3 #46544740772 aprobó typecheck/build y **1082/1082** pruebas en el commit `6eb4bc75ff9c12e9899f9c6241e02bec9dc6dbf5`. Esta suite no incluye los tests bajo `tests/integration/`. La prueba nueva E2E sigue pendiente de ejecución.

**Bloqueo:** los workflows Área 2→3 #46544741014 y global #46544740756 no alcanzan las suites: el typecheck de Área 2 falla en `2/src/narrative-graph-envelope.ts:717` (`readonly JsonValue[]` no asignable a `JsonValue`). No se modifica fuera de `3/`.

**Límites:** TXT UTF-8 con idioma pasado explícitamente; no valida detección, variante, OCR ni EPUB/DOCX/PDF. No se declara cobertura 30/30 de adquisición.

## 2026-11-30 — Confirmación de CI local de Área 3

Se confirmó #46545117664: typecheck/build correctos, **1082/1082 pruebas aprobadas** y cero fallos. La E2E de ingesta real para 30 idiomas está añadida, pero el workflow local no incluye `tests/integration/`; el workflow cruzado #46545123501 se detiene antes de las suites por el error externo TS2322 en `2/src/narrative-graph-envelope.ts:717`. Se documentó el análisis y la propuesta en `docs/BLOQUEO_INTEGRACION_AREA2_NARRATIVE_GRAPH_ENVELOPE.md`. La Puerta A permanece abierta.

## 2026-11-30 — Auditoría de codificación: UTF-32 no atraviesa canonicalización

Se detectó desalineación entre el lector de Área 1 (UTF-32LE/BE admitido) y el modelo canónico de Área 1 (validadores de encoding/BOM y expectedBom excluyen UTF-32). El adaptador canónico de Área 2 también limita los tipos de encoding/BOM. Se crea `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md` con rutas, causa, propuesta, riesgos y aceptación. No se editan archivos fuera de `3/`.

## 2026-11-30 — CI final del avance de adquisición

CI Área 3 #46545401672 confirmó typecheck/build y **1082/1082 pruebas aprobadas**. CI Área 2→3 #46545401537 sigue fallando antes de las suites por TS2322 en `2/src/narrative-graph-envelope.ts:717`. Se mantiene la E2E real TXT de 30 idiomas como añadida pero pendiente de ejecución. La brecha UTF-32 entre lector y modelo canónico está registrada en `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`. No se declara Puerta A superada ni se inicia Fase B.

## 2026-11-30 — Retirada de E2E acoplada y prueba de contrato serializado

Durante la revisión de cumplimiento de `INSTRUCCIONES_IA.md` se detectó que la E2E añadida previamente importaba directamente `../../../1/dist/index.js`. Se eliminó ese test porque el contrato prohíbe imports entre áreas y exige fixtures/DTOs serializables. Se amplió `tests/multilingual-document-snapshot.test.mjs` con round-trip JSON y comprobaciones de texto literal, longitud UTF-16 y secuencias combinantes/no-BMP. Esta prueba es de consumidor/contrato; no valida el lector de Área 1 ni permite marcar LANG-01.

CI 2→3 #46545636433: compilación y build pasaron, suite de Área 3 e integración real 2→3 pasaron; la suite de Área 2 tuvo un único fallo por aserción de versión obsoleta (espera 0.12.26, obtiene 0.12.27). El error TS2322 anterior no se reproduce y se reclasifica como antecedente no vigente.

## 2026-11-30 — CI de corrección y verificación cruzada

Commit de snapshot `ce7065ce5c8dd09b3b2fafc054cfe947e7da771d`. CI Área 3 #46545993745 SUCCESS: typecheck y **1083/1083** pruebas. CI 2→3 #46545993509: compilación/build, suite Área 3 e integración real 2→3 pasan; el workflow queda rojo por un fallo unitario de Área 2 que compara versión 0.12.26 esperada con 0.12.27 real en `2/tests/domain-extraction-audit-adapter.test.mjs:200`. CI global #46545993566: typecheck/build de las tres áreas, suite Área 1, suite Área 3 y pruebas de integración cruzada pasan; falla por la misma aserción de Área 2. Se confirma que el antiguo TS2322 no es el bloqueo actual. La prueba nueva de round-trip serializado de Área 3 está dentro de las 1083 aprobadas.

## Reauditoría de HEAD — estado UTF-32 y workflows verdes

Se revisó el HEAD `d09c6aed1c96df74f191738153a357adc5adebc0`, el lector y canonicalizador de Área 1, el adaptador de Área 2, la matriz y los documentos de prioridad.

**Hallazgo:** UTF-32LE/BE continúa declarado en el lector y el mapa byte↔UTF-16 de Área 1, pero no está aceptado por los validadores de encoding/BOM del modelo canónico de Área 1 ni por el adaptador de Área 2. El cálculo de BOM del modelo canónico tampoco contempla cuatro bytes. La incidencia se mantiene abierta en `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`.

**CI:** #46546265798 (Área 2→3) y #46546265787 (global 1→2→3) terminaron SUCCESS. No se interpreta el verde como prueba de UTF-32 ni como acreditación de adquisición 30/30.

**Archivos actualizados en esta tanda:** estado, plan, matriz, directriz prioritaria y ficha de bloqueo UTF-32, además de esta bitácora. **No se modificaron archivos fuera de `3/`.**

**Pruebas:** no se ejecutó código ni se añadieron pruebas de runtime en esta tanda; fue una reauditoría estática del código remoto y actualización documental. Las pruebas específicas UTF-32 del recorrido canónico quedan pendientes de las áreas propietarias. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-11-30 — Mandato del propietario: desarrollo propio sin programas de terceros

- **Objetivo:** dejar la regla de propiedad y desarrollo propio explícita y permanente para que cualquier IA/desarrollador que entre en Área 3 sepa cómo continuar sin volver a preguntar.
- **Decisión del propietario registrada:** todo el Motor Literario debe ser creado, diseñado, implementado, probado y mantenido por el propio proyecto. No usar programas, bibliotecas, frameworks, SDK, paquetes funcionales, APIs, servicios, motores ni modelos preentrenados de terceros para resolver capacidades del producto.
- **Alcance técnico:** aplica a lectura/OCR/segmentación, detección de idioma, Unicode, análisis lingüístico y narrativo, gramática, estilo, continuidad, traducción, modelos, recursos, persistencia, búsqueda y orquestación. Los motores y algoritmos serán propios.
- **Política creada:** `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`, con reglas de admisión, procedencia/licencias, datos, pruebas, auditoría y continuidad.
- **Documentación sincronizada:** `INSTRUCCIONES_IA.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md`, `docs/MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`.
- **Corrección de dirección técnica:** el backlog ya no propone seleccionar un motor generativo externo para traducir; exige diseñar y desarrollar un motor propio.
- **Transparencia sobre herramientas actuales:** `3/package.json` declara TypeScript como herramienta de compilación; Node.js es el runtime; GitHub/Actions aloja el repositorio y CI. Se registran como infraestructura externa actual, no como capacidades propias. La auditoría exhaustiva de dependencias transitivas, imports, lockfiles y workflows de las tres áreas queda pendiente. No se afirma que el toolchain completo sea propio.
- **Límite de cambios:** todos los cambios de esta tanda se hicieron dentro de `3/`. La política se formula como mandato para el proyecto completo, pero no se editaron carpetas 1, 2 ni la raíz.
- **Pruebas:** no se añadieron ni ejecutaron pruebas de runtime; la tanda es normativa/documental.
- **Siguiente paso obligatorio:** al continuar, leer la política primero, inventariar dependencias/imports y revisar el árbol de dependencias de Área 3; después continuar Fase A de obtención 30 idiomas y los bloqueos de integración. No introducir ninguna dependencia funcional externa.

### Resultado de validación CI del control de imports

- **Commit probado:** `30d66444404712b395babaa0d1fffc63b29c7e05`.
- **Área 3 CI #46547545851:** SUCCESS; typecheck y build aprobados; **1085/1085 pruebas aprobadas, 0 fallos**.
- **Integración Área 2→3 #46547545876:** SUCCESS.
- **Integración global #46547545859:** SUCCESS.
- **Conclusión:** el guardrail estático de imports externos directos en `3/src/` queda validado en CI. No se extiende esta conclusión a dependencias transitivas, procesos externos, red dinámica, binarios ni licencias.


## 2026-11-30 — Endurecimiento del gate de evidencia de corpus multilingüe (readiness 0.2.0)

**Objetivo:** impedir que registros sintéticos, mixtos o con metadatos lingüísticos/jurídicos incoherentes puedan inflar la preparación de corpus real por idioma.

**Inspección previa:** se leyó en modo solo lectura `1/src/language-corpus-manifest.ts`. El productor declara `kind`, `goldBaseLanguages`, `rightsBasis`, `dataClassification` y `piiDisposition`, pero no contiene un campo independiente de `sourceOrigin` ni evidencia explícita de adjudicación gold. La puerta anterior de Área 3 no consumía la clasificación sintética.

**Archivos modificados exclusivamente dentro de 3/:**
- `src/multilingual-corpus-readiness.ts`: readiness 0.2.0; exige registro monolingüe e idioma gold coincidente, rechaza `synthetic`, comprueba coherencia derechos/clasificación/PII y valida sintaxis BCP 47 y forma canónica ISO 15924.
- `tests/multilingual-corpus-readiness.test.mjs`: fixtures de contrato ampliados y cinco pruebas positivas/negativas para sintético, registro monolingüe, correspondencia gold, tags, scripts y coherencia de derechos/PII.
- `docs/VALIDACION_ESTRICTA_EVIDENCIA_CORPUS.md`: contrato, límites y bloqueos de Área 1.
- `INSTRUCCIONES_IA.md`, puente Área 1→3, matriz 30 idiomas, directriz prioritaria, backlog, plan y estado: sincronizados.

**Decisiones:** no se modifica Área 1 ni Área 2; no se descargan fuentes ni se incorporan textos externos. La forma sintáctica BCP 47 no consulta el registro IANA y la comprobación ISO 15924 no verifica un release oficial. `candidate-ready` solo significa preparado para revisión independiente.

**Pruebas:** se escribieron cinco pruebas nuevas. El checkout local no se pudo clonar porque el entorno no resolvió `github.com`; no se afirma todavía que typecheck/build/tests pasen. La CI del commit debe resolverlo.

**Resultado:** 0/30 idiomas con corpus real completo acreditado. Puerta A ABIERTA / NO ACREDITADA; Fase B BLOQUEADA. Los bloqueos productores de `sourceOrigin` y `goldAdjudicated` permanecen abiertos.

**Siguiente paso:** solicitar al productor Área 1 un DTO versionado con attestations explícitas de originalidad y adjudicación, más paquetes serializados de evidencia vinculados a originales auténticos; revisar originales autorizados por cada idioma antes de abrir interpretación.


## 2026-11-30 — Corrección de typecheck y cierre CI del gate readiness 0.2.0

**Primer intento:** commit `7ebd5db265a12cd0b294824b8412c8cebca9ed23`. CI Área 3 #46552365286 falló en typecheck por `noUncheckedIndexedAccess`: varias referencias `parts[index]` dentro del parser BCP 47 podían ser `undefined`. La integración Área 2→3 #46552365235 se detuvo en el mismo typecheck. No se ejecutaron suites en esa ejecución.

**Corrección:** commit `adef76233c454a95fdf99d9af959792a18fa0cf2`. El parser usa un acceso acotado y seguro para todas las posiciones. No se relajó el compilador ni se desactivó la regla.

**CI final del commit de corrección:**
- Área 3 quality #46552439233: SUCCESS; typecheck/build y **1120/1120**.
- Área 2→3 #46552439047: SUCCESS; Área 2 **699/699**, Área 3 **1120/1120**, integración **15/15**.
- Global 1→2→3 #46552439067: SUCCESS; Área 1 **892/892**, Área 2 **699/699**, Área 3 **1120/1120**, integración global **21/21**.

Los resultados confirman compilación, pruebas unitarias y contratos técnicos de este snapshot. No validan automáticamente la adquisición ni el análisis lingüístico de los 30 idiomas. Se mantienen G-DATA-30 **0/30**, G-EXTRACT-30 **0/30 integral** y Fase B **BLOQUEADA**.


## 2026-11-30 — Evaluación de interpretación 0.2.0: visibilidad de los 30 idiomas

**Motivo:** el evaluador anterior solo incluía idiomas con unidades. Un idioma sin datos desaparecía de la salida y podía confundirse una lista parcial con cobertura completa.

**Cambio:** `src/multilingual-interpretation-evaluation.ts` ahora devuelve siempre `languageCoverage` con los 30 códigos objetivo y recuentos de documentos test/evaluados, fenómenos, gold, unidades analizadas/abstenidas y cobertura. Los estados son `not-evaluated`, `partial` y `measured`. `measured` solo cubre los grupos presentes; no certifica el idioma completo.

**Pruebas añadidas:** `tests/multilingual-interpretation-evaluation.test.mjs` comprueba 30 filas cuando no hay gold y 1 idioma medido/29 no evaluados cuando solo existe evidencia gold en español.

**Datos:** no se descargó ni incorporó corpus; no se modificó el estado 0/30. No se infieren métricas reales a partir de fixtures sintéticos. CI pendiente para este cambio.


### 2026-11-30 — Evaluador gold 30 idiomas v0.2.0 y CI

**Cambio:** se añadió `languageCoverage` al informe de `src/multilingual-interpretation-evaluation.ts`. La salida enumera siempre los 30 idiomas, con documentos test/evaluados, fenómenos presentes, gold positivo, unidades analizadas/abstenidas, cobertura y estado `not-evaluated` / `partial` / `measured`. La etiqueta `measured` se limita a los grupos de fenómeno presentes; no implica dominio del idioma completo.

**Pruebas:** dos escenarios nuevos verifican los 30 registros de cobertura cuando falta gold y el caso de un solo idioma con gold (1 medido, 29 no evaluados).

**CI del commit `6fb5dd749fdce627dbd7fcff5c4547f4501b0625`:**
- Área 3 [#46553281855](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553281855): SUCCESS, **1122/1122**.
- Área 2→3 [#46553281685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553281685): SUCCESS, **715/715 + 1122/1122 + 15/15**.
- Global 1→2→3 [#46553281743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46553281743): SUCCESS, **892/892 + 715/715 + 1122/1122 + 21/21**.

No se descargó ni incorporó corpus. La cobertura de adquisición real sigue 0/30; las pruebas sintéticas validan únicamente los cálculos/estados del evaluador.


### 2026-11-30 — Gold negativo frente a ausencia de revisión

Se amplió el contrato de unidades del evaluador gold con estado de revisión, dos referencias distintas y adjudicación explícita. Se añaden contadores de unidades revisadas/pendientes y se evita que cero anotaciones positivas se interprete automáticamente como ausencia de gold. Las métricas siguen null cuando no existe denominador. Pruebas cubren negativo adjudicado y revisión pendiente.


### 2026-11-30 — Evaluador gold 0.3.0, pruebas de negativo adjudicado

El CI de Área 3 para el código de evaluación v0.3.0 terminó SUCCESS con **1123/1123 y 0 fallos** (run #46553873749, commit `31009d1af64584bdbc3a7353f269c481e4ef58df`). La versión 0.3.0 distingue revisión gold pendiente de negativa exhaustivamente adjudicada. Los workflows del commit documental posterior `45fd5861ecc7185f97d583980b233084134c3f6d` aún se ejecutan.

No se ha recibido corpus auténtico; 0/30 se mantiene.


### 2026-11-30 — Readiness 0.3.0: independencia real de documentos

Se detectó que identificadores diferentes podían ocultar el mismo contenido fuente, y que la fuga de un documento entre particiones solo rechazaba el registro posterior. Se implementaron controles agrupados por identidad: coherencia de propietario/referencia/hash, rechazo global de identidades con fuga y detección de digests originales/canónicos repetidos entre documentos declarados distintos. Las pruebas se ajustaron para que extractos de una misma obra compartan metadatos originales estables.

**Verificación:** Área 3 SUCCESS 1126/1126; integración Área 2→3 SUCCESS 715/715 + 1126/1126 + 15/15. Integración global en curso. No se incorporaron corpus reales: 0/30.


Confirmación posterior: la integración global para el commit `7b53fb2e67c509af801f12fd99760fc5d85749e8` terminó SUCCESS con Área 1 892/892, Área 2 715/715, Área 3 1126/1126 e integración 21/21, cero fallos (workflow #46554548817).


### 2026-11-30 — Readiness 0.4.0: alcance y cobertura por variante

La puerta de adquisición ahora puede recibir el inventario explícito de variantes objetivo desde los manifiestos de Área 1. Se validan los tags BCP 47, se rechazan registros fuera del alcance y se muestran variantes objetivo/cubiertas/ausentes por idioma. Si falta una variante, el idioma no obtiene `candidate-ready`; sin mapa declarado se conserva `not-scoped`, evitando declarar cobertura regional por inferencia.

Pruebas de variantes completas, faltantes, fuera de alcance y listas duplicadas. CI de Área 3: **1129/1129**, cero fallos (run #46555196077). Integración global #46555196084 seguía en ejecución. No se recibieron datos propios autorizados; corpus real 0/30.


Confirmación de integración readiness 0.4.0 para commit `c1a3a2c9d785f5881c2330a31191d877008961e1`: workflow global #46555196084 SUCCESS con Área 1 892/892, Área 2 715/715, Área 3 1129/1129 e integración 21/21; workflow Área 2→3 #46555196076 SUCCESS con 715/715, 1129/1129 y 15/15. Cero fallos en ambos.


### 2026-11-30 — Readiness 0.5.0: bloquear alcance de variantes ausente

La auditoría del gate 0.4.0 detectó que `not-scoped` no impedía `candidate-ready`. Se añadió `target-variant-scope-not-declared` para que ningún idioma sin inventario maestro explícito supere la preparación. El mapa requerido debe proceder de los manifiestos de Área 1, nunca de los datos observados. Se modificó el fixture de control completo para declarar alcance para los 30 idiomas y se añadió una prueba que demuestra que tres documentos sin alcance no alcanzan `candidate-ready`. Código commit `0858144062adb48e6cc562fcdde0932c96ce1a4e`; pruebas commit `8fa7790a45d00a473a6f8f3392c7f1de7fc7861e`. CI pendiente de verificación al redactar esta entrada. Corpus auténticos 0/30.


Verificación y corrección: la primera ejecución del test tras el cambio encontró un error de sintaxis en el fixture (secuencia de salto de línea escapada); se corrigió en commit `8fa7790a45d00a473a6f8f3392c7f1de7fc7861e`. El CI posterior de Área 3 terminó SUCCESS con **1130/1130**, cero fallos (#46555835300, commit `3449bb51a132cc61400e256b651d78e232e25172`) y repitió SUCCESS 1130/1130 en #46555844153. Integración Área 2→3 #46555844133: **715/715 + 1130/1130 + 15/15**, cero fallos. Integración global #46555844154 estaba en curso.


### 2026-11-30 — Evaluación de Multilingual Open Text como fuente candidata

**Objetivo:** ampliar la investigación de fuentes reales para los 30 idiomas sin confundir la presencia de textos publicados con adquisición verificada.

**Fuente primaria:** Palen-Michel, Kim y Lignos, *Multilingual Open Text Release 1: Public Domain News in 44 Languages*, LREC 2022, https://aclanthology.org/2022.lrec-1.224.pdf. Se consultaron la descripción del corpus, la lista de 44 idiomas, la Tabla 1 de conteos y las notas de procedencia/licencia.

**Trabajo realizado:**
- Contraste de la tabla de idiomas del estudio con el catálogo de 30 códigos objetivo.
- Identificación de 16 idiomas con presencia: en, zh, es, fr, ru, pt, ko, bn, ur, tr, fa, id, vi, el, uk y th.
- Extracción de los conteos de artículos publicados para cada idioma, conservando el dato como conteo del paper y no como inventario actual.
- Registro de los 14 idiomas que no aparecen en MOT Release 1.
- Análisis de limitaciones: fuente editorial VOA, género noticias, variantes regionales africanas para fr/pt, ausencia de gold y necesidad de revisar originalidad individualmente.
- Creación de `docs/MOT_EVALUACION_CANDIDATA_30_IDIOMAS.md`.
- Actualización del plan, estado y directrices de arranque.

**Decisión:** MOT permanece como fuente candidata de investigación, no admitida. La colección por sí sola no satisface dos fuentes/titulares ni dos géneros. La etiqueta de idioma del sitio no demuestra idioma original. El artículo señala que ciertos contenidos pueden ser adaptaciones/traducciones y documenta un campo de paralelo inglés para lao; esos casos no pueden contarse como original monolingüe sin revisión.

**Derechos:** el paper informa que los textos VOA incluidos se consideran de dominio público en EE. UU. y que la colección se distribuye bajo CC BY 4.0. El paper académico está bajo CC BY-NC 4.0. No se verificó cada registro ni jurisdicción/uso del proyecto; queda pendiente la revisión legal individual.

**Pruebas y validación:** no se modificó código ejecutable ni se ejecutaron tests, typecheck o build. Este cambio es investigación documental. No se descargaron archivos ni se calcularon hashes. No se afirma CI.

**Resultado:** 16/30 con presencia en la fuente; 14/30 ausentes; 0 documentos descargados/admitidos; 0/30 corpus reales acreditados. La Puerta A permanece abierta y Fase B bloqueada.

**Siguiente paso:** solicitar a Área 1 inventario de originales y snapshots propios; verificar licencias, privacidad, originalidad y variantes por documento; identificar segunda fuente/titular y otro género por idioma.


### 2026-11-30 — Cruce consolidado de cobertura candidata 30 idiomas

Se cruzaron dos listas previamente investigadas: 12 códigos objetivo visibles en la lista YAML de Common Corpus y 16 idiomas de MOT Release 1. El resultado de búsqueda documental es una unión de 22/30; ocho códigos no aparecen en ninguna de esas dos listas: hi, sv, he, ro, cs, da, no y ta.

Se creó `docs/MATRIZ_CONSOLIDADA_FUENTES_CANDIDATAS_30_IDIOMAS.md`, que clasifica cada idioma en cuatro grupos (ambas fuentes, solo MOT, solo Common Corpus, ninguna) y define el siguiente orden de investigación. Se actualizó el plan y el estado.

**Límite:** 22/30 es cobertura de candidatos, no adquisición. No se descargaron documentos, no se verificaron licencias individuales, no se comprobaron hashes, no se recibieron snapshots de Área 1 y no se adjudicó gold. MOT y Common Corpus no satisfacen por sí solos el umbral de diversidad de fuentes/géneros. No se modifica código ni otras carpetas.

**Validación:** cambio exclusivamente documental; no se ejecutaron typecheck, build ni tests. No se afirma CI. Corpus reales admitidos y readiness permanecen 0/30.


### 2026-11-30 — Investigación dirigida de fuentes para hi, sv, he, ro, cs, da, no y ta

**Objetivo:** reducir las lagunas de fuentes candidatas en los ocho idiomas que no aparecían en Common Corpus ni MOT Release 1, sin contar traducciones como originales ni confundir catálogo con adquisición.

**Fuentes revisadas:** Språkbanken (catálogo sueco y releases CC BY); HeOCR htext (releases separados CC0/CC BY/CC BY-SA y derechos por obra); artículo del Knesset Corpus; CLARIN ParlaMint 5.0 (CC BY 4.0, debates parlamentarios en checo, danés y noruego, entre otros); ParlSpeech V2 (CC0, discursos en checo/danés/sueco); ParlLawSpeech 2026 (parlamentos checo y danés, discursos, proyectos y leyes); Wikisource y su política de reutilización; JRC-Acquis como corpus paralelo auxiliar, no evidencia automática de texto original rumano.

**Entregable:** `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md`, con ficha por idioma, licencias/restricciones, riesgos de traducción, variantes y siguiente acción.

**Decisiones:** para sv/he/cs/da/no existen rutas institucionales concretas que merecen auditoría de release; para hi/ta se requiere selección bibliográfica obra-por-obra y búsqueda de fuentes institucionales adicionales; para ro JRC solo puede apoyar tareas paralelas y queda pendiente encontrar un corpus monolingüe original con derechos claros. Las licencias deben confirmarse en el archivo/release exacto. No asumir que una colección tiene una licencia global.

**Validación:** no se descargó contenido; no se seleccionaron documentos; no se calcularon hashes; no se ejecutó el intake ni se modificó código. Investigación documental únicamente. No se afirma CI ni pruebas técnicas.

**Estado:** rutas candidatas documentadas 8/8; documentos autorizados/admitidos 0; corpus reales 0/30. Puerta A abierta.

## 2026-11-30 — Evaluación de candidatos hindi, rumano y tamil; comprobación de handoff Área 1

**Objetivo:** ampliar la investigación de obtención real sin confundir colecciones públicas con recursos propios ni aceptar licencias de compilación como derechos sobre textos fuente.

**Archivos:** nuevo `docs/EVALUACION_CANDIDATOS_EXTERNOS_HI_RO_TA_2026-11-30.md`; actualización de `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`, `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md`, `INSTRUCCIONES_IA.md`, `PLAN_DE_TRABAJO.md` y `ESTADO_Y_PROGRESO.md`.

**Investigación:** IITB Hindi v2.0 declara 45.075.242 oraciones y CC BY-NC 4.0 para la compilación, con licencias propias por fuente; ELRC_1144 describe un corpus rumano cultural público pero no muestra licencia del texto; Thamizhmalai declara Apache-2.0 sin trazabilidad suficiente de cada obra web; Tamil Literature Corpus declara CC BY-NC-SA 4.0 y 4.839.830 palabras con permisos de colaboradores por confirmar.

**Auditoría de dependencias:** se leyó el intake de Área 1 y se consultaron README, registro maestro y manifiestos hi/ro/ta. Las tres fichas tienen `resources: []`; el registro sigue `tracking-only`. El pipeline de Área 1 solo incorpora recursos creados por el equipo o encargados con derechos documentados a favor del proyecto. No se encontró evidencia real para recepción en Área 3.

**Decisiones:** no descargar ni incorporar los candidatos mientras no se acrediten derechos, procedencia y finalidad. No usar corpus externos para poblar paquetes propios. No modificar código ni contratos compartidos. Mantener 0/30 y las puertas bloqueadas.

**Pruebas y límites:** cambio documental únicamente; no se ejecutaron tests, build ni typecheck. No se calcularon hashes locales porque no hubo descargas. Las cifras y licencias citadas son las declaradas en las fichas públicas y requieren revisión jurídica/documental antes de uso.

**Commit inicial del nuevo informe:** `60d88f314e5d4e4d41459cb42bb75e391c115d72`.

## 2026-11-30 — Auditoría de presencia nominal UD 2.19 para los 30 idiomas

**Objetivo:** actualizar la cobertura del inventario de fuentes usando el release vigente, sin confundir un índice con adquisición ni con permiso de uso.

**Fuente oficial:** UD 2.19 publicado el 15-11-2026, 402 treebanks en 226 lenguas; ficha CLARIN enumera nominalmente los 30 idiomas objetivo. Documentación de licencias de UD: licencias mixtas por treebank; revisar LICENSE.txt y License: del README. La licencia de anotación puede no cubrir textos subyacentes y algunas muestras están barajadas o sin palabras.

**Cambio:** creado `docs/AUDITORIA_COBERTURA_UD_2_19_30_IDIOMAS.md` y actualizados registro, prioridad, instrucciones, plan y estado.

**Decisión:** catalog-presence 30/30; 0 treebanks aprobados; 0 descargas; 0 hashes locales; 0/30 corpus reales completos acreditados. No se descarga el release completo. La siguiente unidad de evaluación será cada treebank, incluyendo variante, fuente original, licencia de texto y anotación, tamaño, splits y continuidad.

**Límites:** solo investigación documental dentro de 3/. No se modificó código ni se ejecutaron pruebas.

## 2026-11-30 — Selección y auditoría README de treebanks UD 2.19

**Objetivo:** pasar del índice multilingüe a candidatos de repositorio concretos por cada idioma objetivo y registrar las licencias/géneros declarados en README.

**Trabajo:** se seleccionó un treebank por idioma (30 candidatos). Se recuperaron 29 README oficiales desde UniversalDependencies y se extrajeron los campos License y Genre cuando estaban disponibles. Dutch-Alpino se localizó por búsqueda de repositorio, pero no se pudo recuperar README; no se infiere su licencia.

**Hallazgos:** diez candidatos declaran NC (ru, it, ar, hi, ur, tr, pl, he, uk, ta). Bengali-BRU y Greek-GUD se etiquetan grammar-examples; Tamil-TTB se etiqueta news. Los demás tienen metadatos de género diversos, que son declaraciones del repositorio, no validación independiente.

**Decisiones:** no descargar aún. La licencia de anotaciones puede no cubrir el texto subyacente; falta inspeccionar LICENSE.txt, fuentes, titulares, originalidad, continuidad y splits. Los recursos UD externos no reemplazan los paquetes propios de Área 1.

**Archivos:** nuevo `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`; actualización de registro, prioridad, instrucciones, plan y estado.

**Estado:** 29 README revisados; 0 LICENSE.txt revisados; 0 derechos de texto fuente acreditados; 0 descargas; 0 admitidos; 0/30 corpus completos. Sin cambios de código ni pruebas.

## 2026-11-30 — Revisión LICENSE.txt y detección de conflictos

**Trabajo:** recuperados 29/30 archivos LICENSE.txt de los treebanks UD seleccionados; Dutch-Alpino sigue sin contenido recuperable.

**Hallazgos críticos:** Italian-ISDT declara NC-SA 3.0 en README y cabecera de LICENSE, pero el archivo contiene un bloque legal BY-SA 3.0; Turkish-IMST declara NC-SA 4.0 en README y NC-SA 3.0 en LICENSE. Ambos se bloquean hasta confirmación del titular. Turkish-IMST deriva de IMST/MST, por lo que se debe revisar la cadena de derechos. Diez candidatos declaran NC en README.

**Actualización:** informe de selección actualizado con resultados de LICENSE y discrepancias. Registro, prioridad, instrucciones, plan y estado documentan la nueva puerta de licencias.

**Límites:** no se descargaron datos; no hay hashes locales ni derechos de texto fuente acreditados. No se modificó código ni se ejecutaron pruebas.

## 2026-11-30 — Corrección de recuperación de README y verificación Includes text

**Trabajo:** se repitió la lectura de README.md/README.txt y LICENSE.txt en los 30 repositorios UD seleccionados. Se confirmó 30/30 README (29 README.md y 1 README.txt para Dutch-Alpino) y 30/30 LICENSE.txt. El informe anterior indicaba 29/30 por buscar únicamente README.md; se corrigió.

**Metadatos:** los 30 README declaran `Includes text: yes`. Esta señal solo indica que el paquete contiene texto; no resuelve derechos del texto subyacente. Se anotaron riesgos concretos: Chinese-GSD es tradicional; GSDSimp es conversión de escritura desde el tradicional; Portuguese-Bosque mezcla pt-PT/pt-BR; English-EWT incluye textos de LDC2012T13 con derechos de terceros. Chinese-GSD/Japanese-GSD tienen valores Parallel no triviales pendientes de aclaración. Dutch-Alpino se recuperó y ya no está pendiente.

**Estado:** 30/30 README, 30/30 LICENSE, 30/30 Includes text yes; derechos de texto fuente aprobados 0/30; descargas 0; hashes 0; treebanks admitidos 0; paquetes propios 0/30. No se modificó código ni se descargaron datos de corpus.

## 2026-11-30 — Auditoría de procedencia, derechos y continuidad

**Trabajo:** se leyeron secciones de procedencia/copyright y particiones de los README de candidatos UD. Se creó `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md` con hallazgos por los 30 idiomas y decisiones provisionales.

**Hallazgos:** English-EWT identifica derechos subyacentes de terceros; Spanish-AnCora refiere licencia GNU heredada del corpus original frente al metadato CC BY 4.0; French-GSD y Thai-TUD son sentence-shuffled; Ukrainian-IU/Romanian-RRT/Dutch-Alpino requieren demostrar disjunción por documento; Portuguese-Bosque mezcla pt-PT/pt-BR; Chinese-GSDSimp deriva de GSD tradicional; Polish-PDB mezcla fuentes paralelas/traducidas; Google legacy treebanks distinguen licencia de anotación y texto fuente.

**Decisión:** no admitir ni descargar ningún candidato. `Includes text: yes` no equivale a autorización. Derechos de texto fuente aprobados 0/30; descargas 0; hashes 0; corpus propios completos 0/30. No cambios de código ni pruebas.

## 2026-11-30 — Auditoría Common Voice 27.0 para los 30 idiomas

**Trabajo:** se consultó el catálogo oficial de Mozilla Data Collective y la documentación de Common Voice. Se identificaron paquetes Scripted Speech 27.0 para los 30 idiomas objetivo con CC0-1.0 en las fichas consultadas. Se documentaron locales zh-CN/zh-TW/zh-HK y nb-NO/nn-NO por separado y los tamaños del catálogo en `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md`.

**Interpretación:** fuente complementaria de audio y transcripciones cortas para voz/ASR/pronunciación. No aporta por sí sola libros, documentos largos, continuidad narrativa, corpus gold morfosintáctico ni dos fuentes/propietarios y dos géneros por idioma. La licencia CC0 requiere revisar el dataset específico y waiver del titular del texto; no identificar hablantes ni usar datos demográficos.

**Estado:** presencia catalográfica 30/30; descargas 0; archivos MP3/TSV inspeccionados 0; hashes 0; admitidos 0; paquetes propios READY_OFFLINE 0/30. No se modificó código ni se ejecutaron pruebas.

## 2026-11-30 — Handoff formal a Área 1 para evaluación externa

Se creó `docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md` y se amplió el puente Área 1→3. El intake de paquetes propios requiere recursos creados por el equipo o encargados con derechos a favor del proyecto; no debe reutilizarse para Common Voice. Se solicita una ruta DTO separada, etiquetada `external-evaluation-only`, con licencia/waiver, hashes, verificación MP3↔TSV, separación por voz y texto, y controles de privacidad. La solicitud está pendiente; no se han descargado datos ni se ha aprobado una ruta.

## 2026-11-30 — Corrección de condiciones de Common Voice

Se revisaron fichas individuales de Common Voice 27.0 y se encontró la condición explícita de no identificar hablantes y no re-host/re-share. Se corrigieron la auditoría, solicitud de Área 1, puente, instrucciones y estado. Se prohíbe crear espejos, almacenamiento compartido o distribución. Se requiere aclaración escrita del steward por locale/release antes de cualquier procesamiento; si se autoriza procesamiento local temporal, deberá ser privado y cumplir retención/eliminación. No se descargó ni inspeccionó ningún recurso.

## 2026-11-30 — Plan operativo de encargos para corpus propios

Se creó `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`. El documento estructura la captación de textos originales por encargo para los 30 idiomas, derechos expresos a favor del proyecto, mínimo de 3 documentos independientes, 2 creadores/fuentes, 2 géneros, particiones documentales disjuntas, revisión gold doble y adjudicación. La matriz se inicializa en `NOT_REQUESTED`. No se han contactado autores ni recibido obras/contratos; es un plan de ejecución, no adquisición consumada. No se modificó código ni se ejecutaron pruebas.

## 2026-11-30 — LNG-011A.3: Leipzig Corpora y rectificación Common Voice

Se creó `docs/AUDITORIA_LEIPZIG_CORPORA_30_IDIOMAS.md`. El catálogo Leipzig enumera los 30 idiomas objetivo, pero sus datos se derivan de fuentes web y se entregan como oraciones separadas/barajadas; no ofrece los documentos completos. La licencia aplicable por descarga sigue pendiente y no se descargó material. Además se corrigió la auditoría Common Voice tras consultar sus términos legales oficiales: CC0 para uso computacional, acceso por MDC, no espejar ni redistribuir, y prohibición de identificar hablantes. No se incorporó ningún recurso ni cambió 0/30 paquetes propios.

## 2026-11-30 — LNG-011B.2: brief de autoría y recepción de recursos originales

Se detectó y revisó el commit de Área 1 `d4c2f8a389c29ce19bd14fa4d529f4a949bd3289` (`feat(area-1): add safe intake for own language resources`). La herramienta `stage-own-language-resource.mjs` admite archivos locales propios/encargados, conserva bytes y calcula SHA-256; la auditoría local valida archivos y manifiestos. No descarga ni genera recursos.

Se inspeccionaron los 30 manifiestos remotos: todos existen, todos tienen `resources: []`, registry `tracking-only`. Se añadieron el brief `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md` y el tablero `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`. No se contactaron creadores, no hay encargos firmados ni archivos recibidos; no se ejecutó el auditor local. El estado real se mantiene 0/30.

## 2026-11-30 — LNG-011C.1: cobertura por variante y precisión de licencia Leipzig

Se inspeccionaron los 30 manifiestos de Área 1 y se transcribieron los `targetVariantTags`: 93 etiquetas objetivo en total. Los 30 manifiestos tienen cero recursos; 0/93 variantes presentan evidencia aceptada. Se creó `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md`. Se documentaron riesgos de mezcla de escrituras/regiones para zh y de registro/dialecto para ar, y la necesidad de aclarar si el alcance no/nb/nn incluye Bokmål y Nynorsk.

También se corrigió la lectura de licencia Leipzig: el catálogo externo registra CC BY-NC 4.0, pero describe una distinción entre consultas/interfaz y corpus descargables CC BY. La página oficial de uso no pudo leerse por anti-bot; no se descarga nada hasta confirmar el archivo y sus términos exactos. No se modificó código ni se ejecutaron pruebas.

## 2026-11-30 — LNG-011C.2: catálogo de locales Common Voice 27.0

Se consultó el catálogo MDC y la documentación oficial de Common Voice. Se identificó al menos un locale Scripted Speech v27.0 para cada idioma base de los 30 objetivos. El noruego figura como `nb-NO` y `nn-NO`; se registró la necesidad de conciliar estas variantes con el manifiesto de Área 1. Se creó `docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md` con la matriz de locales, límites de representatividad y aptitud exclusiva para evaluación ASR/voz.

No se descargó ni inspeccionó ningún dataset, no se calcularon hashes y no se emitió DTO externo. Se mantiene el uso fuera del intake propio, acceso por MDC, sin re-host/re-share ni identificación de hablantes. No cambia el estado de corpus propios (0/30 READY_OFFLINE) ni el de variantes aceptadas (0/93).


## 2026-11-30 — LNG-012: primera entrega de corpus original propio en 30 idiomas

Se redactaron 30 microficciones originales, una por cada idioma base del catálogo. Cada pieza se compuso por separado; no se tradujo un texto fuente común ni se incorporaron corpus, diccionarios, traducciones, modelos o textos de terceros. Los archivos se guardaron en `data/corpus-original-seed-30/corpus.jsonl`, con manifiesto y SHA-256 `798ccdda0e7348f5cdc7564c7763d5d47134f5486a044025259ee5f8f8b6297e`.

Se añadió `tests/original-seed-corpus-30.test.mjs`: verifica 30 idiomas, 30 IDs únicos, contenido mínimo, procedencia propia declarada, ausencia de traducción entre semillas, estado no validado y SHA-256 exacto. Se documentó el alcance en `docs/CORPUS_SEMILLA_ORIGINAL_30_IDIOMAS.md`.

**Límite y honestidad:** estos son textos originales redactados para el proyecto, no observaciones empíricas recogidas del mundo real. La autoría asistida requiere confirmación de titularidad humana/proyecto y la calidad lingüística requiere revisión independiente. Por tanto, no se cuentan como corpus empírico adquirido, no superan la puerta de readiness, no cubren las 97 variantes y no generan métricas gold. No se alteró ningún contador de adquisición.

Commits: corpus `86f503339564685534627609535aed00a8c6816d`; manifiesto `67b918f25f97a038b49b0ddb51645d82dc395304`; prueba `39c1bd382c7fc9266d4e5f13ff4e7435b7dc0fc3`; documentación `881f2628616f8064651054f8779da493a9d60952`. Resultado de CI aún pendiente de comprobación.


## 2026-11-30 — LNG-012: corrección y CI del corpus semilla

La primera CI falló únicamente en el test nuevo porque el mínimo de longitud estaba expresado en unidades UTF-16 (70) y rechazaba el texto chino. Se cambió la comprobación a puntos de código Unicode con mínimo 40; el test mantiene las comprobaciones de cobertura, IDs, procedencia, no traducción, estado y SHA-256. No se alteró el contenido del corpus ni su digest.

Validación del commit `0ef80371d177874b5fc95907ab3d4f7ac3762c11`:
- Área 3: **SUCCESS**, workflow [#46565672870](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565672870).
- Integración Área 2→3: **SUCCESS**, workflow [#46565672797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565672797).
- Integración global: **SUCCESS**, workflow [#46565673004](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565673004).

La CI demuestra que el código y las pruebas pasan. No certifica que los idiomas hayan sido revisados por hablantes nativos, ni transforma estos textos redactados en observaciones empíricas.


### 2026-11-30 — Ampliación del corpus original propio: +60 textos

- Se creó `data/corpus-original-seed-30/expansion-60.jsonl` con dos textos adicionales por cada uno de los 30 idiomas base: 60 registros nuevos, 30 pares idioma/texto, géneros de misterio y vida cotidiana.
- Cada registro incluye ID propio, código base, género, texto original compuesto, declaración de autoría asistida, ausencia de fuente de terceros, ausencia de traducción desde otra semilla y estado ORIGINAL_AUTHORED_UNREVIEWED.
- Se amplió `tests/original-seed-corpus-30.test.mjs` con controles de cantidad, IDs únicos, 30 idiomas × 2 registros y procedencia/estado.
- Commit de datos: `e03180f0e880c7fff05a16ee788e4e4af5a5bd88`. Commit de pruebas: `d08abea5ead6af4fe94d6032ce5fafaab6957621`.
- Conteo acumulado de material redactado: 90 documentos; 3 por idioma base. Cobertura regional etiquetada: 30/97. Corpus empírico acreditado: 0; readiness: 0/97.
- No se incorporó contenido de terceros ni se modificó otra área. La ejecución CI de los nuevos commits debe consultarse antes de declarar la suite aprobada.

### 2026-11-30 — Primera ampliación de variantes regionales: +20

- Se creó `data/corpus-original-seed-30/regional-expansion-20.jsonl`: 20 textos originales etiquetados para en-US/en-GB/en-CA/en-AU, zh-Hans/zh-Hant/zh-Hant-TW/zh-Hant-HK, es-ES/es-MX/es-AR/es-419, fr-FR/fr-CA/fr-BE, de-DE/de-AT/de-CH y ru-RU/ru-UA.
- Se añadió `regional-expansion-20.manifest.json` y un test que valida tags esperados, unicidad, idioma base, longitud, procedencia, no traducción y estado no validado.
- Commit de datos: `625d255f2071119be297cbef2cd75e9d97a7ceee`.
- Cobertura etiquetada: 50/97; faltan 47 etiquetas. El uso de etiquetas regionales no sustituye revisión dialectal independiente. Corpus empírico acreditado 0; readiness 0/97.
- No se incorporó material de terceros ni se modificó otra área.


### 2026-11-30 — Ampliación regional final de 47 etiquetas

- Se añadieron 47 textos originales para las 47 etiquetas pendientes, desde `zh-Hans-CN` hasta las variantes Tamil y Noruegas, en `data/corpus-original-seed-30/regional-expansion-47.jsonl`.
- Se añadió manifiesto con alcance, procedencia y exclusión explícita del contador empírico. No se usaron fuentes ni textos de terceros; cada pieza se compuso directamente para su etiqueta prevista, sin traducción desde otra semilla.
- Se amplió `tests/original-seed-corpus-30.test.mjs` para comprobar etiquetas exactas, IDs únicos, longitud mínima por puntos de código Unicode, procedencia, no traducción, no terceros y estado no validado.
- Acumulado verificable en archivos: **157 textos redactados**, **97/97 etiquetas cubiertas**. Esto es cobertura editorial de etiquetas, no corpus empírico ni validación dialectal.
- Corpus empírico acreditado: **0**. Readiness: **0/97**. Revisión humana independiente y confirmación de titularidad pendientes.
- Todo el cambio permanece dentro de Carpeta 3.

## 2026-12-01 — Política vinculante de datos originales sin terceros

Se formalizó docs/POLITICA_DATOS_ORIGINALES_SIN_TERCEROS.md. A partir de esta decisión no se incorporarán ni utilizarán datos, textos, corpus, diccionarios, traducciones, modelos, anotaciones o recursos lingüísticos de terceros. Las auditorías históricas de catálogos quedan como investigación no operativa y no autorizan descargas ni integración.

Se separan tres clases: fixtures sintéticos de prueba; textos originales asistidos no revisados; y documentos humanos originales encargados al proyecto. Los 157 textos ya redactados (30 idiomas base y 97 etiquetas) no se cuentan como corpus empírico ni gold. No se atribuye autoría humana, competencia nativa, contratos, revisiones o aprobaciones inexistentes.

Estado comprobable al registrar esta decisión: 0 documentos humanos recibidos y acreditados; 0 documentos empíricos admitidos; 0/97 variantes con readiness empírico; 0 recursos de terceros incorporados. El trabajo técnico puede continuar con fixtures sintéticos propios, manteniendo las puertas de admisión bloqueadas. Próximo hito: lote local real recibido por encargo y validado por Área 1; Área 3 solo consume su DTO.

## 2026-12-01 — Detección de duplicados de contenido entre idiomas

Se corrigió una brecha en assessMultilingualCorpusReadiness: la detección previa de SHA-256 duplicados se ejecutaba dentro de cada idioma, por lo que un mismo contenido exacto declarado bajo dos idiomas diferentes podía superar las comprobaciones locales. Ahora se construyen índices globales de SHA-256 de fuente original y texto canónico; si un digest aparece asociado a más de un idioma base, todos los registros afectados se rechazan con duplicate-source-content-across-languages y/o duplicate-canonical-content-across-languages.

Se añadió una prueba de regresión en multilingual-corpus-readiness.test.mjs que cubre ambos tipos de colisión usando únicamente fixtures sintéticos propios. Commits: d8c64268d284e6117f86d51dd99e8ec3c2d7d6e4 (implementación) y 50014a68f5bca96f873faa0dcd821f39275d0e96 (prueba).

Validación CI: el estado combinado consultado para el commit de prueba no devolvió checks; no se afirma que typecheck/build/tests hayan pasado. Pendiente ejecutar o confirmar la suite completa.



## 2026-12-01 — Analizador propio de integridad Unicode para los 30 idiomas

Se implementó `src/multilingual-text-integrity.ts`, exportado desde `src/index.ts`. Inspecciona sustitutos altos/bajos aislados, cuenta unidades UTF-16 y escalares válidos por separado, compara NFC sin mutación, detecta controles bidireccionales, caracteres invisibles/de formato, controles no permitidos y U+FFFD, y reporta mezcla de finales LF/CRLF/CR. Los hallazgos conservan offsets UTF-16 y extractos del original.

Se añadieron pruebas sintéticas en `tests/multilingual-text-integrity.test.mjs` y documentación en `docs/INTEGRIDAD_UNICODE_MULTILINGUE.md`. Se actualizaron las instrucciones de continuidad y el plan. No se propone la eliminación automática de controles RTL ni ZWJ/ZWNJ, que pueden ser legítimos en varios sistemas de escritura. No se incorporaron paquetes, corpus ni recursos de terceros.

Commits de implementación/pruebas/exportación/documentación: `83a38d1`, `90b45c5`, `d7ebb39`, `11318bc`, `d6cafc7`. La confirmación CI del HEAD documental queda pendiente; no se declara suite aprobada hasta consultar el workflow.


## 2026-12-01 — Intake de originales humanos encargados al proyecto

Se implementó `src/multilingual-source-intake.ts`, exportado desde `src/index.ts`. El módulo separa fixtures sintéticos, textos asistidos no revisados y originales humanos encargados directamente. Los dos primeros quedan excluidos de evidencia empírica. Para un original humano exige referencias privadas al artefacto/custodia, autoría, concesión directa de derechos y declaración de originalidad; privacidad aprobada; dos referencias de revisión distintas; SHA-256 de formato válido, longitud positiva, fecha UTC, digest declarado verificado, no procedencia de terceros y no traducción desde semilla compartida.

El resultado máximo es `awaiting-independent-verification`, nunca admitido. El validador no abre el archivo, no recalcula el digest, no autentica personas ni revisa contratos; sus campos son declaraciones pendientes de comprobación externa. Se añadió `tests/multilingual-source-intake.test.mjs` con fixtures sintéticos para exclusiones, flujo candidato, terceros, traducciones, derechos, privacidad, revisores y campos inválidos; y `docs/INTAKE_ORIGINALES_HUMANOS_MULTILINGUES.md`.

Commits: implementación `d456be640b825aaf35c5928dbadb43a0277103fa`; pruebas `e2467643f76c2ab32e203c5f21555d7e98ef1bc8`; corrección de entrada ausente `96dde66528648ebb3f6b7fcc643ebdecd2af2d11`; prueba de entrada ausente `d7962c2be1e561022c7b40c530c9b0cc05ae69aa`; exportación pública `c07fc0c1e2646c223d161fd0e0dcd871340f957b`; documentación `3dedcb6e1060a66610531c8cdf192e0e9e7e6c7f`.

No se recibió ni incorporó ningún documento humano. No se usaron datos ni software de terceros. CI del HEAD completo queda pendiente de comprobación.


## 2026-12-01 — Corrección del primer CI del intake

El workflow del commit `1d5061deac18de740e7121a07f5cfee3ffae10d1` completó type-check correctamente, pero falló en la suite: 1.172 pruebas, 1.169 correctas y 3 fallidas. El análisis de logs identificó:
1. El intake rechazaba el código de idioma de dos caracteres `es` por una expresión regular que exigía tres; se amplió el validador de referencias para aceptar identificadores de dos caracteres.
2. Dos expectativas de pruebas de saltos de línea no seguían el orden real de detección por aparición; se corrigieron para CRLF/LF/CR según la secuencia de entrada.
3. Un fixture chino de variante `zh-Hans` no alcanzaba el mínimo de 40 escalares impuesto por el test; se amplió con una continuación original redactada para el proyecto. Sigue marcado como texto asistido no revisado y no empírico.

Commits correctivos: `fb31880303dcaacdfa13d9bab243a349228db6cf`, `f7b07888cc5fa3603b7a9b3377d3bb7ff04c9a64`, `e5af0523394dd62123de1054dceb76a02984ea45`. Se debe esperar y revisar el workflow disparado por el último commit antes de declarar la suite aprobada. El fallo previo queda documentado; no se oculta ni se etiqueta como éxito.


## 2026-12-01 — Segunda iteración CI y correcciones adicionales

El workflow `46577702942` confirmó type-check correcto y 1.170/1.172 pruebas correctas, pero detectó dos expectativas/fixtures restantes:
- El segundo test de saltos de línea esperaba orden distinto al de aparición real CRLF→LF; se corrigió la expectativa.
- La pieza china `zh-Hant-HK` del conjunto regional tenía menos de 40 escalares; se amplió con texto original adicional, manteniendo la etiqueta de texto asistido no revisado y no empírico.

Commits: `27b1e777d1d58117af42410dd644ac411eff40d8` y `982bbc920baf962549764b8b38f7c1f328782ca0`. Se disparó un nuevo workflow Área 3 para el HEAD `982bbc9`; su resultado está pendiente. Los fallos anteriores no se consideran resueltos hasta que la ejecución finalice y el test completo quede verde.


## 2026-12-01 — Suite completa aprobada para el código del intake

El workflow de Área 3 del commit `982bbc920baf962549764b8b38f7c1f328782ca0` terminó correctamente. Type-check correcto; build ejecutado; suite Node: **1.172 tests, 1.172 pass, 0 fail**. Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577784123. Se documenta el resultado ligado a ese SHA; los commits documentales posteriores tienen workflows propios y no se afirma su estado hasta consultarlos.


## 2026-12-01 — Nuevo analizador propio de puntuación multilingüe

Objetivo: añadir una primera capacidad editorial concreta para 30 perfiles sin depender de correctores, diccionarios, paquetes ni servicios externos.

Archivos:
- `src/multilingual-punctuation-analysis.ts`: perfiles y reglas de superficie, validación de entrada, límites de 2.000.000 unidades UTF-16, hallazgos con offsets y extractos.
- `tests/multilingual-punctuation-analysis.test.mjs`: pruebas sintéticas para 30 códigos, espacio antes/después, decimales, tipografía francesa, no imposición de espacios CJK, signos repetidos, offsets tras emoji y entradas límite.
- `docs/ANALISIS_PUNTUACION_MULTILINGUE.md`: alcance, decisiones y límites.
- `src/index.ts`: exportación pública.

Reglas: los perfiles con separación por espacios detectan espacio antes de coma/punto y posible ausencia de espacio posterior; francés añade candidato de espaciado antes de ; : ? !; zh/ja/th no reciben reglas de espaciado; todos los perfiles pueden reportar repetición literal de signos. Las repeticiones se excluyen del patrón de tres puntos para no marcar automáticamente la elipsis ASCII.

No se reescribe ni normaliza el texto. Los hallazgos son candidatos y pueden ser falsos positivos por citas, abreviaturas, diálogos, poesía o estilo. No es corrector ortográfico/gramatical ni acredita cobertura lingüística. Los datos de test son sintéticos y no constituyen corpus humano.

Commits: módulo `59f8c7aa3b27a3ead68b5f16ead233b07d234cde`; pruebas `d77404852c73e6d4f1961dcb97e6e8f3ba4e7e4a`; documentación `8f9893a41eae250f96b91960d0dfbe34e99e291b`; exportación `a6e8ab753fab7d1dad5a075bda2d8557073c4dcc`. Validación CI pendiente de consulta.


## 2026-12-01 — Corrección de type-check del analizador de puntuación

El workflow `46578145254` falló en type-check antes de ejecutar build/tests. TypeScript estricto señaló seis usos de indexación de cadenas que podían producir `string | undefined` con `noUncheckedIndexedAccess`. Se sustituyeron lecturas por índice por `String.prototype.charAt`, que devuelve una cadena definida. Corrección: `3647dbe968816012cc479db09c21d4bc31da0439`. La ejecución de validación del nuevo HEAD queda pendiente; no se declara aprobado.


## 2026-12-01 — Ajuste de expectativa en prueba de puntuación

El workflow `46578238823` pasó type-check, pero la suite quedó en 1.179/1.180. El test del ejemplo `Hola ,mundo.Sigue.` esperaba un único caso de falta de espacio posterior; el analizador detectó dos (tras coma y punto), que es el resultado correcto para la entrada. Se corrigió la expectativa de la prueba a 2; no se modificó la regla del analizador. Cambio: `7425a891f9f40109b4fb4be6846cc1af68a9ad9d`. Falta validar el nuevo HEAD.


## 2026-12-01 — CI aprobado del analizador de puntuación

Tras corregir la expectativa del test (la entrada contenía dos faltas de espacio posteriores, no una), GitHub Actions aprobó el módulo y la documentación en el HEAD `ea6ba7718729112085c1a6eaf7ccbb0e1ffa6283`. Type-check correcto; build correcto; suite completa: **1.180 pruebas, 1.180 aprobadas, 0 fallidas**. Workflow Área 3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46578326837. Esto valida el paquete Área 3 en ese SHA; no implica que los workflows de integración cruzada estén aprobados.

## 2026-12-01 — Contexto regional y validación estructural de locale

Se implementó `src/multilingual-locale-context.ts`, con parser acotado de etiquetas `language[-script][-region][-variant...]` y resolución frente al idioma base declarado. Canonicaliza casing, conserva script/región/variantes y distingue locale ausente, válido, malformado e incompatible. Rechaza explícitamente extensiones/private-use fuera del alcance. Se exportó desde `src/index.ts`.

Pruebas sintéticas propias: `tests/multilingual-locale-context.test.mjs`; documentación: `docs/CONTEXTO_REGIONAL_MULTILINGUE.md`. Los ejemplos pt-BR/pt-PT, zh-Hans/zh-Hant, nb-NO/nn-NO y en-US/en-GB verifican únicamente estructura y coherencia de código. No activan reglas regionales ni acreditan variantes lingüísticas reales. No se incorporó material externo ni corpus humano.

Commits: módulo `a832b19ce278a60e942144d257d389e299731b10`; pruebas `1a281527782ee16d408b23696080358478d8bfb1`; documentación `272a609e82e69063b1141d3f704d0ddee8a4d05d`; exportación `3d08a8705b2c7cc5153f1d9e5308f20028ef69ba`. Validación CI del HEAD posterior pendiente.

## Corrección de pruebas de locale — 2026-12-01

El primer CI del módulo pasó type-check, pero falló 1 de 1.187 pruebas: el fixture esperaba que `nb-NO` y `nn-NO` coincidieran con el código base contractual `no`. Se corrigió el fixture para probar `no-NO`, sin introducir alias lingüísticos no definidos por el contrato. Se reforzó además el parser para rechazar códigos base fuera de los 30 admitidos y variantes duplicadas. Type-check/build/suite del HEAD corregido quedan pendientes de CI.

Commits correctivos: fixture `de41f19dbf70172fb38a77b2121d0106cc375b9d`; validación de idioma y variantes `5fb00abe22318b4e9d5239260724af1b28faeb4f`; pruebas adicionales `8c9595c5058f04f5357df14f53b045d3f1cbe59c`.

## Reconciliación locale con catálogo target — 2026-12-01

Se conectó el resolver regional con `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`: la etiqueta debe pertenecer al alcance declarado del idioma base. Así se aceptan `nb-NO` y `nn-NO` dentro del grupo target `no` por asignación explícita del catálogo, sin convertirlos en alias ni afirmar equivalencia. Se añadió prueba exhaustiva para las 97 etiquetas. CI posterior pendiente. Los workflows cruzados anteriores fallaron en type-check por errores en archivos de otras áreas (`evidence.ts`, `implicit-subject-candidates.ts`, `pronoun-antecedents.ts`, `relative-clause-candidates.ts`, `shared-subject-candidates.ts`, `verbal-ellipsis-candidates.ts`); no atribuir esos errores al parser locale ni declararlos resueltos.

## Integración locale en la ingesta — 2026-12-01

La compuerta `assessMultilingualSourceIntake` ahora valida `language` y `variantTag` contra `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`. Rechaza idiomas fuera de los 30 objetivos y etiquetas que no estén asignadas exactamente al grupo declarado; no repara casing ni infiere alias. El fixture positivo pasó a `es-MX`, y se añadieron pruebas para idioma desconocido, variante de otro grupo y casing incorrecto. Documentación: `docs/INGESTA_IDIOMA_VARIANTE.md`. Esto valida coherencia del manifiesto, no autenticidad lingüística ni corpus empírico. CI de los commits recientes aún debe confirmarse.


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


### 2026-12-01 — Guía gold operativa

- [x] Definir protocolo común de anotación para nueve fenómenos.
- [x] Documentar offsets, Unicode, ambigüedad, abstención, revisión independiente y adjudicación.
- [x] Añadir matriz de riesgos de escritura/segmentación para 30 idiomas.
- [ ] Elaborar anexos por idioma, variante y tarea con revisión humana competente (0/97).
- [ ] Aprobar taxonomías de etiquetas por tarea (0/9).
- [ ] Mantener recepción de originales propios como prioridad P0; no contar la guía como adquisición.
- [ ] Ejecutar typecheck, build y suite en CI para los cambios actuales.


### 2026-12-01 — Integración del ciclo de anotación y adjudicación

- [x] Añadir identificador estable de unidad de revisión a cada juicio independiente.
- [x] Crear adjudicación separada con trazabilidad a dos o más juicios originales.
- [x] Exigir dos anotadores distintos y adjudicador independiente por identificador.
- [x] Transformar adjudicación validada al contrato gold del evaluador multilingüe.
- [x] Añadir esquema JSON y pruebas de puente.
- [ ] Añadir cobertura explícita de juicios negativos revisados en el almacén de anotaciones (sin inferirlos por ausencia).
- [ ] Ejecutar typecheck/build/tests en CI.
- [ ] Aprobar anexos por especialistas para las 97 variantes.


### 2026-12-01 — Verificación CI y corrección de fixtures de procedencia

- [x] Type-check de Área 3 aprobado en GitHub Actions.
- [x] Build y suite completa aprobados: 1.248/1.248 pruebas, 0 fallidas, en commit 145b88d0d76ccd1dfee212d54ebd65efab9a25ab.
- [x] Corregidos fixtures de 97 variantes para usar snapshots únicos y escrituras explícitas Hans/Hant cuando el tag lo declara.
- [x] Corregidos fixtures de registros repetidos de un mismo documento para conservar titular, referencia de fuente, digest y snapshot coherentes.
- [x] Corregido el fixture de normalización para usar realmente un acento Unicode descompuesto, no una secuencia literal de escape.
- Se corrigió además el acceso indexado estricto del parser BCP 47 con charAt y fallback seguro.
- La CI aprobada acredita compilación y comportamiento de pruebas; no acredita calidad lingüística, autenticidad del corpus ni validación humana.


### 2026-12-01 — Catálogo de perfiles de revisión y anexos por idioma

Se implementó un catálogo programático para las 97 variantes declaradas, reutilizando exclusivamente los metadatos técnicos propios del perfil superficial y el inventario BCP 47 ya versionado. El catálogo distingue tag base, script, región y alias nb/nn; no deduce diferencias lingüísticas por región. Todos los perfiles son inmutables y permanecen en `draft-unreviewed`, con aprobación regional falsa por diseño y requisitos de doble revisión más adjudicador distinto.

Se redactaron 30 anexos operativos (uno por idioma) con foco de revisión, preservación Unicode, preguntas que deben resolver especialistas y listas de aprobación pendientes. Se añadió índice de las 97 etiquetas. No se incorporó texto externo ni se presentó material sintético como humano.

Pruebas añadidas: siete casos para cobertura 97/30, Hans/Hant, nb/nn, rechazo de tags fuera de alcance y estados no aprobados. Ejecución CI aún pendiente. No hay cambio en datos: 0 documentos humanos acreditados, 0 corpus admitidos, 0/97 variantes empíricas validadas, 0/97 anexos gold aprobados.



## Puerta de aprobación de directriz por variante y tarea — 2026-12-01

El validador de anotaciones comprueba ahora que `variantTag` pertenezca exactamente al catálogo de 97 perfiles y que su grupo de corpus coincida con `language`. La adjudicación solo puede convertirse en `InterpretationGoldAnnotation` si recibe un registro de aprobación de directriz para la misma variante, idioma, tarea y versión (`schemas/multilingual-locale-guideline-approval.schema.json`). Ese registro exige dos referencias de revisores distintas y un aprobador diferente. La ausencia de aprobación, el tag fuera de catálogo, la discordancia de alcance o la autoaprobación bloquean la salida gold.

El nuevo control es una puerta estructural: las referencias no autentican identidades, no demuestran independencia efectiva ni certifican calidad lingüística. Los perfiles siguen todos en `draft-unreviewed`; no se ha aprobado ninguna directriz real y el test usa un registro sintético exclusivamente para probar la compuerta. La revisión de cada variante/tarea sigue pendiente.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.


## 2026-12-01 — Reparto operativo confirmado: Fase 3 COMPRENSIÓN-30

- Se confirmó Carpeta 3 como responsable de comprender los escritos adquiridos en los 30 idiomas.
- Se creó `RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md` y `INDICE_OPERATIVO.md`.
- La comprensión incluye lenguaje, contexto, entidades, diálogos, interacciones, relaciones, acciones, eventos, tramas, subtramas, cronologías, causalidad y continuidad.
- Carpeta 3 consume el runtime de Carpeta 1 y los datasets versionados de Carpeta 2; no vuelve a adquirir fuentes.
- Estado inicial COMPRENSIÓN-30: 0/30 aceptados; el análisis descriptivo de 90 muestras sintéticas no acredita comprensión completa.


## 2026-12-01 — análisis conservador de secuencias mixtas de puntuación

- Se amplió `multilingual-punctuation-analysis.ts` a versión 0.2.0 para detectar secuencias adyacentes mixtas como `?!` y `؟!`, que la implementación anterior no agrupaba.
- Se preservan `...`, `…` y `……` como elipsis convencionales.
- Los hallazgos siguen siendo candidatos de revisión contextual; no se modifican textos ni se declara error lingüístico.
- Se añadió `tests/multilingual-punctuation-mixed-runs.test.mjs` con pruebas sintéticas propias de offsets UTF-16, caracteres suplementarios y puntuación en español, inglés, árabe e hindi.
- Los cambios están en `main`: implementación `22e1ce35092efa84ef1d524c76708ee1a7a66fbf`, pruebas `e36a72f5b58e4737505f3cdc5b05afa4ccd03e7a`. La documentación se actualizó en el commit siguiente.
- **CI aún no verificada para esta tanda**. No declarar el cambio validado hasta observar typecheck, build y suite completa.
- Esta mejora no cambia los contadores de COMPRENSIÓN-30 ni acredita corpus o comprensión real en ningún idioma.


- Ampliación del mismo trabajo: se incorporó una matriz de 30 muestras sintéticas originales (una por código oficial) para ejecutar y comprobar offsets de hallazgos tipográficos en todos los idiomas. No son corpus humanos ni gold lingüístico.
- Commit de la matriz de pruebas: `0c3d86661e613d38f370b2ae27f943e57cc52a88`; documentación de cobertura actualizada después.


### 2026-12-01 — Detección de ciclos en el grafo de causalidad narrativa

- **Objetivo:** detectar contradicciones estructurales en relaciones causales anotadas, sin inferir causalidad desde el texto.
- **Problema detectado:** el auditor validaba cada vínculo y la dirección temporal individual, pero no comprobaba ciclos dirigidos entre varios vínculos supported.
- **Decisión técnica:** recorrer el grafo causal con DFS determinista. Solo entran relaciones supported `causes`, `contributes-to`, `enables` y `prevents`; correlaciones, relaciones desconocidas y vínculos ambiguos quedan fuera.
- **Implementación:** nueva señal `causal-cycle-detected` con IDs de eventos y evidencias exactas de los eventos/vínculos del ciclo. El adaptador editorial la convierte en hallazgo candidato de continuidad, pendiente de revisión humana.
- **Pruebas añadidas:** ciclo de dos eventos, exclusión de ciclos construidos solo con correlaciones y detección de un ciclo local dentro de un grafo mayor.
- **Archivos:** `src/narrative-causality-audit.ts`, `src/narrative-causality-finding-adapter.ts`, `tests/narrative-causality-audit.test.mjs`, `docs/AUDITORIA_CAUSALIDAD_NARRATIVA.md`.
- **Versiones:** auditor causal 0.2.0; adaptador causal 0.2.0.
- **Límites:** un ciclo anotado es una alerta para revisar; no prueba un error narrativo, pues puede haber cronología no lineal, paradojas temporales o anotaciones especializadas. No se extraen relaciones automáticamente del idioma.
- **Pruebas CI:** pendientes para este conjunto exacto de commits al registrar esta entrada. No declarar aprobado hasta que termine el workflow de Área 3.
- **Estado COMPRENSIÓN-30:** no cambia; esta mejora es una capacidad estructural del consumidor y no acredita corpus, gold ni comprensión lingüística validada en los 30 idiomas.


- **Corrección detectada por CI:** el primer typecheck encontró dos incidencias: el recorrido DFS tenía un error de sintaxis y la unión pública de razones no incluía el nuevo tipo de señal. Ambas se corrigieron antes de aceptar el cambio.
- **CI de Área 3:** workflow [#46772592035](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772592035), commit `fa254a38af1ee88a9cd92d4c6ae7f125bca05969`, terminó **SUCCESS**: typecheck, build y suite automatizada aprobados.
- **Integraciones cruzadas:** workflows [#46772592034](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772592034) y [#46772592079](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772592079) seguían en ejecución al registrar este resultado; no se declara éxito global.


### 2026-12-01 — precisión semántica en continuidad de recuerdos

- **Problema:** el auditor de memoria marcaba uso antes de formación o después de olvido para cualquier evento `used`/`recalled`, incluso cuando la fuente lo clasificaba como mera mención o investigación.
- **Cambio:** las señales de disponibilidad temporal ahora requieren `useMode: relied-on`. Mencionar o investigar un recuerdo no se interpreta como depender de él.
- **Versionado:** `character-memory-audit.ts` pasa a 0.3.0.
- **Pruebas:** se agregaron regresiones que distinguen mención/investigación de dependencia explícita y conservan la detección de dependencia posterior al olvido.
- **Documentación:** `docs/AUDITORIA_MEMORIA_PERSONAJES.md` actualizado.
- **Límite:** el modo de uso sigue siendo una anotación de la fuente; no se infiere automáticamente de los textos ni se declara comprensión lingüística.
- **CI de esta tanda:** pendiente de observar. No marcar como validada hasta que termine el workflow de Área 3.


### 2026-12-01 — Divergencia explícita entre perspectivas de relaciones

- **Problema abordado:** el auditor mantenía separadas las perspectivas de cada personaje, pero no podía señalar que dos anotaciones explícitamente recíprocas describieran de forma distinta el mismo vínculo en el mismo momento narrativo.
- **Implementación:** `character-relationship-audit.ts` incorpora `relationship-perspective-divergence` y versión 0.4.0. Compara únicamente eventos supported con el mismo `relationshipId`, `timelineId` y `chronologyOrder`, y con observer/other invertidos. Si las categorías difieren, conserva las dos evidencias.
- **Integración editorial:** `character-relationship-finding-adapter.ts` pasa a 0.2.0 y convierte la divergencia en candidato informativo, nunca en error confirmado.
- **Pruebas:** casos positivos, IDs distintos, cronologías distintas y adaptación editorial.
- **Documentación:** `docs/AUDITORIA_RELACIONES_PERSONAJES.md` actualizado.
- **Límite:** las diferencias pueden ser perspectivas válidas. No se infiere reciprocidad a partir de nombres ni de similitud textual; la fuente debe compartir expresamente el ID de vínculo y aportar ambos roles.
- **CI de esta tanda:** pendiente. No declarar validada la implementación hasta que finalicen typecheck, build, tests e integraciones.
- **Estado COMPRENSIÓN-30:** sin cambios; esta capacidad consume anotaciones estructuradas y no demuestra extracción lingüística automática ni aceptación de idiomas.


### 2026-12-01 — Empates cronológicos en enlaces decisión-consecuencia

- **Problema:** el auditor aceptaba `decision.chronologyOrder === consequence.chronologyOrder` como enlace temporal válido. Un empate no prueba precedencia.
- **Implementación:** `character-goal-decision-audit.ts` pasa a 0.4.0. Solo acepta como cronológicamente válido el orden estricto decisión < consecuencia. Un empate recíproco emite `decision-consequence-chronology-unordered`; no se confunde con referencia rota ni con consecuencia anterior.
- **Adaptador:** `character-goal-decision-finding-adapter.ts` pasa a 0.4.0 y convierte la nueva señal en candidato informativo de continuidad temporal.
- **Pruebas:** empate recíproco, orden estricto válido y conversión editorial; la suite del adaptador actualiza su catálogo a once señales.
- **Documentación:** `docs/AUDITORIA_OBJETIVOS_DECISIONES_CONSECUENCIAS.md` actualizado.
- **Límite:** la cronología sigue siendo anotada por la fuente; no se infiere a partir del orden del texto, IDs ni orden de entrada.
- **CI:** pendiente de ejecución y verificación. No declarar esta tanda validada hasta observar typecheck, build y tests.
- **COMPRENSIÓN-30:** sin cambios; no se afirma extracción lingüística automática ni aceptación de idiomas.


### 2026-12-01 — Cruce explícito de motivaciones y objetivos

- **Implementación:** nuevo módulo `character-motivation-goal-alignment-audit.ts` (0.1.0). Contrasta fases de motivación y objetivo únicamente mediante enlaces explícitos aportados por la fuente.
- **Señales:** motivación abandonada/cumplida mientras el objetivo sigue anotado como activo; enlace no resuelto; discrepancia de identidad de personaje.
- **Control temporal:** solo se utiliza una referencia de motivación con offset estrictamente anterior al pasaje del objetivo. El orden textual no se presenta como cronología diegética.
- **Seguridad interpretativa:** las diferencias son candidatas a revisión, no errores narrativos; no se deducen enlaces por similitud ni se modifica el manuscrito.
- **Pruebas:** nueva suite con enlaces explícitos, estados terminales, ausencia de precedencia textual, IDs no resueltos, identidad discordante, ambigüedad, evidencia exacta y duplicados.
- **Exportación:** módulo agregado a `src/index.ts`.
- **Documentación:** `docs/AUDITORIA_ALINEACION_MOTIVACIONES_OBJETIVOS.md`.
- **Integración upstream:** pendiente; el módulo no crea un productor de anotaciones ni activa una capability nueva.
- **CI:** pendiente para esta tanda.
- **COMPRENSIÓN-30:** no cambia; no se declara ningún idioma aceptado por este trabajo.


### 2026-12-01 — Corrección de regresión sintáctica en pruebas de alineación

- **Incidencia detectada:** la primera ejecución de CI del módulo de alineación falló porque una aserción `assert.throws` tenía mal cerrados los argumentos de la llamada de prueba. El error era sintáctico del archivo de test, no un fallo de type-check del módulo.
- **Diagnóstico:** ejecución Área 3 #46774109008 y suite Área 2–3 #46774108794: 1.375 pruebas pasaron y una suite no pudo cargarse por `SyntaxError: missing ) after argument list`.
- **Corrección publicada:** se reparó la llamada para que la evidencia inválida y la motivación se pasen como argumentos de la misma auditoría.
- **Commit correctivo:** `c5d3718948726d095f113cf5d1f2d23ef7b96dba`.
- **Validación:** nuevos workflows #46774322322, #46774322324 y #46774322343 en cola al registrar esta entrada. No se declara CI aprobada hasta completarse.


### 2026-12-01 — Validación estricta de fases y estados de anotación

- **Endurecimiento:** la auditoría de alineación ahora rechaza fases no incluidas en los catálogos de objetivos/motivaciones y estados distintos de `supported` o `ambiguous`. Evita que datos inválidos se descarten silenciosamente.
- **Regresión:** añadidas cuatro aserciones para fases y estados no admitidos.
- **Documentación:** aclarado el contrato de validación.
- **CI:** pendiente para el commit actual; la corrección sintáctica previa también está pendiente de validación completa.


### 2026-12-01 — Integración editorial de alineación entre motivaciones y objetivos

- **Código nuevo:** `3/src/character-motivation-goal-finding-adapter.ts`, adaptador de las cuatro señales de alineación al contrato común de hallazgos editoriales.
- **Integridad:** conserva `characterId`, `goalId`, `motivationId` y evidencias exactas del snapshot; descarta señales desconocidas o evidencias de otra revisión y marca el resultado como parcial si omite elementos.
- **Tratamiento:** las discrepancias de motivación/objetivo siguen siendo `candidate/unreviewed`; no se convierten en contradicciones confirmadas ni modifican el manuscrito.
- **Exportación:** añadido el adaptador a `3/src/index.ts`.
- **Pruebas:** `3/tests/character-motivation-goal-finding-adapter.test.mjs` cubre las cuatro señales, severidades, evidencia, omisiones, límites y determinismo.
- **Integración real:** añadida prueba Área 2–3 que ejecuta la auditoría, cruza límites JSON, crea hallazgos y los agrega al lote editorial verificando procedencia y texto inmutable.
- **Documentación:** ampliada `3/docs/AUDITORIA_ALINEACION_MOTIVACIONES_OBJETIVOS.md`.
- **Validación CI:** pendiente para esta tanda; no se declara aprobada hasta completar Área 3, Área 2–3 e integración global.


### 2026-12-02 — Cierre de integración editorial y correcciones verificadas

- **Adaptador editorial:** añadido `character-motivation-goal-finding-adapter.ts`, exportado desde `3/src/index.ts`. Convierte las cuatro señales de alineación en hallazgos candidatos con evidencias exactas.
- **Contrato de lote:** el adaptador expone `warnings` y `omissions` además de `status`, `findings` y `limitations`, para poder conectarse directamente a `aggregateEditorialFindingBatches`.
- **Pruebas:** seis pruebas unitarias del adaptador y una prueba E2E Área 2–3 con JSON roundtrip y agregación al lote editorial.
- **Incidencias CI:** la primera ejecución detectó un nombre de tipo incorrecto; la siguiente reveló que el adaptador no exponía `warnings/omissions`, obligatorios para el agregador. Ambas incidencias se corrigieron; no se marcaron como aprobadas las ejecuciones fallidas.
- **Validación tras correcciones:** Área 3 #46775189594 terminó SUCCESS y Área 2–3 #46775189960 terminó SUCCESS para el commit `3c5dc8979f1398600de1055ffd0ca92f3a77e9a5`. La integración global #46775189723 seguía en ejecución al registrar esta entrada.
- **Límites:** esto mejora la conexión entre anotaciones narrativas y el flujo editorial; no constituye comprensión lingüística autónoma ni modifica las métricas oficiales de idiomas.
