# COMPRENSIÓN-30 — Área 3

**Propósito:** desarrollar comprensión lingüística y narrativa de documentos completos y capítulos en 30 idiomas y 97 variantes objetivo. Esta carpeta desarrolla sus analizadores, razonamiento contextual, evaluación y documentación en paralelo con RUNTIME-30 (Área 1) y DATA-30 (Área 2). Las dependencias y gates condicionan únicamente la integración o aceptación que realmente los necesite; no detienen el trabajo independiente.

## Autoridad y reglas vigentes

1. **Objetivo funcional:** [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md).
2. **Política de corpus externos para Área 3:** [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md), junto con la sección específica de Área 3 en [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md).
3. **Desarrollo simultáneo de las tres áreas:** [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).
4. **Índice de evidencia, decisiones y estado:** [INDICE_OPERATIVO.md](INDICE_OPERATIVO.md) y [ESTADO_Y_PROGRESO.md](ESTADO_Y_PROGRESO.md).

**Adenda operativa vigente (2026-12-12):** para COMPRENSIÓN-30, la autorización general anterior queda limitada. Se permite consultar referencias externas lícitas para investigar y diseñar componentes originales, pero no descargar, importar, copiar, almacenar ni procesar contenido externo como corpus, ni usarlo en fixtures, datasets, entrenamiento, calibración o evaluación. El desarrollo continúa con implementaciones propias, datos originales del proyecto que estén admitidos y fixtures sintéticos claramente identificados. Los pipelines externos permanecen deshabilitados hasta que el propietario revise explícitamente esta adenda. No se incorporan código, modelos, pesos, bibliotecas ni servicios funcionales de terceros.

AGENTS.md regula RUNTIME-30 (Área 1); no debe extrapolarse como política de Área 3. La adquisición primaria y los contratos de DATA-30 siguen bajo responsabilidad de Área 2. Área 3 documenta sus necesidades y consume datos cuya admisión y uso estén justificados.

## Objetivo funcional: siete capacidades

- Comprender personajes, identidades, relaciones y evolución.
- Representar quién conoce cada información, cuándo la adquiere y por qué vía.
- Resolver referencias, pronombres y atribución de diálogos directos e indirectos, conservando ambigüedad cuando falte evidencia.
- Reconstruir acontecimientos, orden narrativo, cronología y retrospecciones.
- Analizar causalidad, contradicciones, motivaciones y consecuencias sin confundir correlación con causa.
- Mantener coherencia narrativa global entre capítulos y obras completas.
- Demostrar resultados mediante validaciones independientes en los 30 idiomas y 97 variantes objetivo.

Los detectores, índices, reglas, tests sintéticos y pipelines son componentes parciales; por sí solos no demuestran comprensión integral. La aceptación debe apoyarse en evidencia trazable, evaluación por idioma y fenómeno, revisión competente y límites explícitos. No declarar el producto terminado por un CI verde o por cobertura sintética.

## Estado de desarrollo

Hay analizadores candidatos y pruebas ejecutables, pero no equivalen a comprensión lingüística o narrativa completa. La aceptación lingüística independiente registrada es **0/30 idiomas y 0/97 variantes**; los borradores propios y las salidas candidatas siguen siendo datos pendientes/no gold hasta su validación.

Implementaciones documentadas:
- src/multilingual-morphosyntax-candidate-analysis.ts: análisis candidato morfosintáctico.
- src/multilingual-pragmatic-figurative-candidate-analysis.ts: pragmática, actos de habla y lenguaje figurado.
- src/multilingual-contextual-lexical-sense-analysis.ts: sentidos léxicos contextuales y polisemia.
- src/multilingual-lexical-relation-candidate-analysis.ts: relaciones léxicas candidatas.
- src/multilingual-comprehension-candidate-pipeline.ts: orquestación de los cuatro analizadores y consolidación de tareas de revisión.

Los detalles, cifras y resultados de CI de incrementos concretos deben leerse como **instantáneas fechadas**, no como garantía del estado actual de la rama. Por ejemplo, el registro de 2.698/2.698 pruebas corresponde al SHA 78b28534; no certifica el estado del código posterior ni la aceptación del producto.

## Corpus externos y cuarentena histórica

No se admite actualmente contenido textual externo como corpus de COMPRENSIÓN-30, incluso cuando una licencia o manifiesto aislado parezca suficiente. La consulta externa se limita a referencias lícitas que no se incorporan a datos del proyecto. Las pruebas nuevas utilizan datos originales propios admitidos o fixtures sintéticos explícitamente identificados; estos últimos no se presentan como corpus humano ni se usan en entrenamiento de producción.

Los **29 archivos históricos** de 3/corpus/human/ permanecen en cuarentena individual con estado quarantined-historical-not-for-use. No deben leerse, procesarse ni usarse en tests, evaluación o entrenamiento. Véanse [README de cuarentena](corpus/human/README.md) y [manifiesto histórico](corpus/human/manifest.json).

La muestra LitBank centralizada en 2/data/external-litbank/ y los informes de evaluadores tienen sus propios alcances y registros. No inferir que se ha adquirido o procesado un corpus nuevo por el mero hecho de estar autorizado o catalogado.

## Arquitectura y responsabilidades

- La comprensión lingüística y literaria corresponde a Área 3.
- La extracción de menciones y relaciones que todavía reside físicamente en 2/src tiene una ruta de migración documentada; no mover ni duplicar módulos sin preservar contratos: [REUBICACION_RESPONSABILIDADES.md](../2/docs/REUBICACION_RESPONSABILIDADES.md).
- El análisis de ciclos en dependencias explícitas identifica candidatos para revisión editorial; un ciclo anotado no demuestra por sí solo incoherencia narrativa ni causalidad.
- La identidad interdocumental requiere revisores distintos, conserva desacuerdos para adjudicación y no fusiona personajes automáticamente: [contrato de quorum](docs/NARRATIVE_CROSS_DOCUMENT_IDENTITY_QUORUM.md).

## Evaluación neuronal con anotaciones humanas

El evaluador de las ocho tareas narrativas exige dos anotaciones humanas independientes por ejemplo, procedencia de test/evaluation y adjudicación explícita de desacuerdos. No acepta etiquetas débiles ni ejemplos sintéticos como gold. El CLI guarda el informe y el checkpoint en almacenamiento privado y mantiene `productionEligible: false`.

- [Protocolo operativo, formato JSONL y ejecución](docs/NARRATIVE_NEURAL_HUMAN_GOLD_EVALUATION.md)
- Comando desde `3/`: `npm run eval:sequence-human-gold`
- Variables requeridas: `COMPRENSION30_PRIVATE_ARTIFACT_DIR` y `COMPRENSION30_SEQUENCE_GOLD_JSONL`.

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Instrucciones de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md)
- [Plan de comprensión lingüística](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md)
- [Contrato DTO de Área 2](docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md)
- [Auditoría del motor existente](docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md)
- [Auditoría de reconciliación documental y permisos](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md)

## Registros históricos

Los resultados de workflows, decisiones de permisos y planes con fecha describen la ejecución o interpretación vigente en ese momento. Cuando una regla haya sido reemplazada, debe quedar rotulada como histórica/supersedida y no presentarse como instrucción operativa actual. Se conserva el registro factual de lo que ocurrió; no se reescriben retrospectivamente resultados de CI ni se atribuyen operaciones de corpus que no estén acreditadas.

## External corpus policy — per-source authorization and rights review

The Area 3 policy in [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md) is governed by the operational addendum dated 2026-12-12: external text may be consulted as lawful research reference only and must not be acquired, imported, copied, stored or processed as corpus, fixtures, datasets, calibration, evaluation or training inputs. Earlier admissions and broader authorizations are superseded for Area 3 until the owner explicitly revises the addendum. The 29 historical quarantined files remain excluded.
