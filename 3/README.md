

> **OBJETIVO FUNCIONAL OBLIGATORIO — COMPRENSIÓN-30 (2026-12-05):** desarrollar comprensión real de escritos completos y capítulos en siete capacidades: (1) personajes y su evolución; (2) quién conoce cada información, cuándo y por qué vía; (3) referencias y diálogos directos e indirectos; (4) acontecimientos y cronologías; (5) causalidad, contradicciones y consecuencias; (6) interpretación coherente a través de obras y capítulos; (7) demostración mediante validaciones independientes en los 30 idiomas y 97 variantes objetivo. Este mandato dirige prioridades, código, pruebas y aceptación. Los detectores aislados, validadores, índices, tests sintéticos y pipelines que solo conectan módulos son medios, no prueba de comprensión integral. Desarrollar las siete líneas de forma funcional y en paralelo; registrar evidencia, incertidumbre y límites. La definición operativa y criterios de terminado están en [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md). No declarar terminado por CI verde o cobertura sintética.

[política vinculante de desarrollo paralelo](../DESARROLLO_PARALELO_3_AREAS.md) · Las tres áreas trabajan simultáneamente; los gates no bloquean trabajo independiente.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. COMPRENSIÓN-30 debe desarrollar analizadores, razonamiento contextual, pruebas y documentación independientes sin esperar el cierre de RUNTIME-30 o DATA-30. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Los registros históricos de bloqueo quedan sustituidos como instrucciones operativas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

# Carpeta 3 — Comprensión de escritos en los 30 idiomas

**COMPRENSIÓN-30 · Desarrollo activo en paralelo desde ahora.** Esta carpeta comprende lenguaje, contexto, diálogos, entidades, acciones, relaciones, tramas, subtramas, cronologías y continuidad. Integra progresivamente los contratos y datos de Áreas 1 y 2; sus gates de aceptación no bloquean el desarrollo independiente. **Política de corpus externos vigente para Área 3:** el propietario autoriza el uso de corpus externos como datos para desarrollo, entrenamiento, calibración, regresión y evaluación de componentes propios, siempre sujeto a los derechos, licencias, privacidad y términos de cada fuente y release. La autorización no permite incorporar software, código, bibliotecas, APIs, servicios funcionales, modelos preentrenados ni pesos de terceros. Los 29 archivos históricos de `corpus/human/` siguen en cuarentena individual y no quedan liberados por la autorización general. La política operativa es [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md), junto con [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md). `AGENTS.md` regula RUNTIME-30 (Área 1) y no debe extrapolarse automáticamente a Área 3.

> **Corpus histórico en cuarentena:** `3/corpus/human/` contiene 29 textos de terceros incorporados bajo una autorización anterior, ahora supersedida. Se conservan físicamente como historial, pero los 29 registros están marcados `quarantined-historical-not-for-use`; no leer, analizar, auditar, usar en tests/evaluación/entrenamiento ni integrar al producto. Los únicos tests activos usan textos propios originales o sintéticos. Véase [README de cuarentena](corpus/human/README.md) y [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md).


**Identidad narrativa entre documentos:** el agregador `auditNarrativeCrossDocumentIdentityReviewConsensus` exige dos revisores distintos, conserva desacuerdos para adjudicación y nunca fusiona personajes automáticamente. Contrato: [quorum de identidad interdocumental](docs/NARRATIVE_CROSS_DOCUMENT_IDENTITY_QUORUM.md).


## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md)
- [Arquitectura maestra y lista fija](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
- [Estado de las tres fases](../ESTADO_INICIAL_FASES_30_IDIOMAS.md)
- [Contrato DTO desde Área 2](docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md)
- [Auditoría del motor existente](docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md)

## Desarrollo activo: comprensión lingüística real de los 30 idiomas

El objetivo práctico y prioritario es desarrollar las cinco capacidades: **(1)** comprensión morfológica y sintáctica completa, **(2)** interpretación contextual del significado, **(3)** relaciones gramaticales y semánticas, **(4)** ambigüedad, modismos, pragmática y matices culturales, y **(5)** validación lingüística independiente por hablantes competentes.

No son capacidades terminadas. Ya existe una primera capa ejecutable de análisis candidato morfosintáctico/contextual en `src/multilingual-morphosyntax-candidate-analysis.ts`, con pruebas para los 120 borradores propios de los 30 idiomas y cola de revisión independiente. Sigue sin ser análisis completo; todos los datos de partida permanecen pendientes/no gold. La aceptación continúa 0/30 y 0/97.

Plan rector y estado honesto: [desarrollo real de comprensión lingüística](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md).

## Procesamiento lingüístico real en desarrollo

Las cinco capacidades prioritarias son morfología/sintaxis completa, significado contextual, relaciones gramaticales/semánticas, ambigüedad/modismos/pragmática/cultura y validación lingüística independiente.

Implementaciones candidatas en ejecución:
- `src/multilingual-morphosyntax-candidate-analysis.ts` (120 borradores).
- `src/multilingual-pragmatic-figurative-candidate-analysis.ts` (240 borradores y patrones aplicables a textos objetivo distintos).
- `src/multilingual-contextual-lexical-sense-analysis.ts` (180 sentidos contextuales y 60 pares de polisemia).
- `src/multilingual-lexical-relation-candidate-analysis.ts` (60 pares de sinonimia aproximada y 60 de antonimia/conversión).
- `src/multilingual-comprehension-candidate-pipeline.ts` unifica esos cuatro analizadores sobre el mismo documento y agrega sus colas de revisión.
- `tests/integration/runtime-30-contextual-lexical-senses.integration.test.mjs` enlaza RUNTIME-30 y el análisis contextual; `tests/integration/runtime-30-lexical-relations.integration.test.mjs` conecta 120 pares semánticos con el runtime. `tests/integration/runtime-30-unified-comprehension-candidate-pipeline.integration.test.mjs` conecta RUNTIME-30 con los cuatro módulos en una sola llamada.

CI Área 3: **2.698/2.698 PASS** en SHA `78b28534` (type-check/build aprobados). El orquestador y su prueba sobre un documento están aprobados en la suite propia. La prueba de integración RUNTIME-30→orquestador está añadida, pero el workflow global se canceló y la integración Área2→Área3 sigue pendiente. **No es comprensión completa:** modismos revisados y validación humana independiente siguen pendientes; aceptación 0/30 idiomas y 0/97 variantes.

Plan rector: [DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md).

## Estado conocido

Hay análisis descriptivo y reglas experimentales con pruebas sintéticas. Eso no acredita comprensión lingüística o narrativa completa en los 30 idiomas. COMPRENSIÓN-30 exige resultados integrados, trazables y evaluados por idioma/fenómeno.

## Responsabilidad

Comprensión lingüística y literaria de los datos adquiridos. La extracción de menciones y relaciones que aún reside físicamente en 2/src está documentada para migración segura en [REUBICACION_RESPONSABILIDADES.md](../2/docs/REUBICACION_RESPONSABILIDADES.md). No se duplicará código ni se romperán dependencias con movimientos improvisados.

## Coherencia narrativa — ciclos en dependencias explícitas

El auditor global de coherencia detecta ahora componentes cíclicos en vínculos explícitos `depends-on` con estado `supported`. Emite un candidato `dependency-cycle` por componente fuertemente conexo, conserva los IDs y la evidencia literal de los vínculos, y excluye los enlaces ambiguos. El recorrido es iterativo y respeta los límites de observaciones y vínculos, incluso en grafos largos. El recorrido y la agrupación de aristas usan `O(V + E)`; la ordenación final de IDs/señales añade el coste de presentación estable.

Un ciclo en las anotaciones requiere revisión editorial: no demuestra por sí solo que la historia sea incoherente ni que exista una relación causal. El auditor consolida relaciones explícitas; no infiere dependencias directamente del texto.


## Datos de evaluación externa y desarrollo paralelo — 2026-12-04

COMPRENSIÓN-30 consume la muestra LitBank CC BY 4.0 centralizada en `2/data/external-litbank/` mediante `scripts/evaluate-litbank-sample.mjs`. El baseline valida alineación de anotaciones de correferencia, entidades, eventos y atribución de diálogo; no mide aún precisión predictiva ni cobertura multilingüe. Los datos externos se usan solo en los alcances que autoriza su licencia. El desarrollo de áreas 1, 2 y 3 es simultáneo.

## Registro histórico de validación de política externa — 5 de diciembre de 2026

> **HISTÓRICO / SUPERSEDIDO COMO REGLA OPERATIVA (6 de diciembre de 2026):** el bloqueo reference-only de esta ejecución reflejaba una interpretación posteriormente corregida. Se conserva para explicar exactamente qué validaron esos workflows; no describe la política vigente ni justifica mantener bloqueados los evaluadores de corpus externos nuevos que sean admitidos conforme a la política actual.

En [Área 3 #47464355552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464355552), type-check, build y suite completa pasaron con los entrypoints LitBank y StorySparkQA bloqueados antes de leer los archivos. Las pruebas de ambos evaluadores verificaban entonces el error de política reference-only; no evaluaban sus datos. Los 29 registros históricos permanecen en cuarentena y el manifiesto los marca con 0 actualmente utilizables. La integración [Área 2→3 #47464355519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47464355519) también terminó SUCCESS, incluyendo las suites e integración real entre productor y consumidor.

**Nota histórica (5 de diciembre de 2026):** en esa fecha los entrypoints LitBank y StorySparkQA estaban bloqueados por una interpretación reference-only que fue corregida el 6 de diciembre. Esa nota describe el estado de aquella ejecución y no constituye la política vigente. La autorización actual permite considerar y utilizar datos externos nuevos tras la revisión individual de fuente, release, derechos, privacidad, procedencia y finalidad. No se afirma aquí que se hayan descargado o procesado nuevos corpus después de la corrección.

