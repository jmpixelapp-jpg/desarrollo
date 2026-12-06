# Base técnica de referencia para COMPRENSIÓN-30

**Fecha:** 2026-12-06  
**Área:** 3 — COMPRENSIÓN-30  
**Rama objetivo:** `main`  
**Naturaleza:** revisión bibliográfica y decisiones de diseño; no es corpus, benchmark ni evidencia de validación.

## Regla de uso de recursos externos

La política vigente para esta carpeta es `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`: los recursos externos se consultan lícitamente solo como referencia técnica para diseñar e implementar componentes originales. No se descargan, importan, copian, almacenan, procesan, anotan, evalúan ni usan para entrenar/ajustar modelos o componentes. Tampoco se incorporan modelos, pesos, bibliotecas, servicios o código de terceros. Los textos históricos en cuarentena no se leen ni reutilizan.

La autorización CC0/dominio público de `PROJECT_PERMISSIONS.md` tiene ámbito exclusivo de RUNTIME-30 (`1/`) y no se extiende a COMPRENSIÓN-30. Por tanto, esta carpeta no puede usar aquella allowlist como corpus de entrenamiento. Esta nota no amplía permisos.

## Hallazgos bibliográficos convertidos en decisiones propias

| Frente COMPRENSIÓN-30 | Hallazgo técnico consultado | Decisión de diseño para el motor propio |
|---|---|---|
| Personajes, identidades y relaciones | La comprensión narrativa exige conectar participantes, eventos y relaciones a escala de documento; las menciones aisladas no bastan. | Mantener expedientes longitudinales por personaje y por obra, con alias, homónimos, roles y cambios separados; cada enlace conserva evidencia, revisión y estado. La coocurrencia nunca confirma identidad ni rol. |
| Conocimiento, memoria y creencias | La comprensión discursiva requiere distinguir información nueva, dada, inferida y atribuida a una perspectiva; el orden temporal es esencial para no anticipar conocimiento. | Mantener tracks por personaje, contenido informativo y línea temporal; separar conocimiento, creencia, sospecha, recuerdo y olvido. Una adquisición requiere evento/fuente/momento compatibles; la proximidad no prueba transmisión. |
| Referencias y diálogo | Correferencia y atribución discursiva son tareas relacionadas pero distintas; el discurso indirecto y la información de estatus requieren contexto discursivo. | Mantener cadenas de menciones con endpoints y evidencia exacta, además de turnos, hablante, destinatario, tipo de acto y atribución. Las alternativas ambiguas permanecen abiertas; no fusionar entidades por similitud de nombres. |
| Acontecimientos, cronología y retrospección | La extracción narrativa integra eventos, tiempo, participantes y enlaces; la cronología exige distinguir expresión temporal, relación entre eventos y construcción de línea temporal. | Separar orden editorial, orden de exposición y tiempo diegético. Representar intervalos y precedencias explícitas, líneas alternativas, flashbacks y anticipaciones; no deducir tiempo histórico desde el orden de capítulos. |
| Causalidad, contradicción y consecuencias | Los marcos de eventos distinguen estructura interna del evento, relaciones temporales y relaciones causales. | Mantener grafos tipados y dirigidos. Correlación, precedencia y coocurrencia no se convierten en causalidad. Cada contradicción debe señalar proposiciones incompatibles, perspectiva, tiempo y evidencias de ambos lados. |
| Coherencia global de capítulos/obras | La teoría narrativa computacional recomienda conectar métodos de NLP con teoría narratológica y mantener claridad sobre qué aspecto de la narración se modela. | La síntesis global debe acumular interpretaciones versionadas, preservar la historia de cambios y explicar qué evidencia posterior revisa una hipótesis anterior. La salida global se deriva de informes auditados y no inventa enlaces. |
| Evaluación lingüística independiente | Los marcos multilingües consistentes deben maximizar comparabilidad sin borrar diferencias tipológicas; las guías de anotación para lenguas de bajos recursos advierten que las pautas centradas en inglés no son universales. | Compartir el contrato de evidencia, no reglas lingüísticas. Cada una de las 97 variantes mantiene perfil, fenómenos admitidos, casos adversariales, anotadores y métricas propios. Si no hay revisión competente, el resultado es `not-evaluated`, no extrapolado. |

## Principios transversales de implementación

1. **Evidencia primero:** toda conclusión enlaza a documento, revisión, span UTF-16 exacto y fuente de la anotación.
2. **Capas separadas:** mención ≠ entidad; entidad ≠ personaje; coocurrencia ≠ rol; orden temporal ≠ causa; declaración ≠ creencia del personaje; creencia ≠ verdad narrativa.
3. **Perspectiva explícita:** almacenar quién afirma, quién cree, quién sabe, quién observa y quién narra, sin colapsarlos.
4. **Tiempo multidimensional:** mantener por separado orden editorial, orden de exposición, cronología diegética, tiempo de enunciación y momento de adquisición de conocimiento.
5. **Abstención calibrada:** usar estados candidate/supported/ambiguous/insufficient-evidence/rejected; no elevar candidatos por mera integración.
6. **Revisión no destructiva:** nuevas evidencias crean una revisión de interpretación; no sobrescriben la evidencia ni el resultado histórico.
7. **Independencia lingüística:** no transferir automáticamente tokenización, pronombres, concordancia, puntuación, elipsis ni pragmática de una lengua a otra.
8. **Pruebas propias:** los fixtures sintéticos originales comprueban contratos y regresiones, pero nunca representan corpus real, gold, competencia lingüística ni aceptación.
9. **Integración ejecutable:** un test transversal debe invocar productores y consumidores reales, comprobar trazabilidad y verificar que los casos ambiguos no se conviertan en conclusiones.
10. **Sin dependencia funcional externa:** las referencias bibliográficas orientan conceptos; no son especificaciones normativas ni código que se copie.

## Referencias técnicas consultadas

1. Nivre et al. (2021), *Universal Dependencies: A cross-linguistic perspective*, Computational Linguistics 47(2), 255–308. DOI: https://doi.org/10.1162/coli_a_00402. Referencia conceptual para consistencia interlingüística y preservación de diferencias tipológicas; no se importa UD ni sus treebanks.
2. Piper, So & Bamman (2021), *Narrative Theory for Computational Narrative Understanding*, EMNLP 2021, pp. 298–311. https://aclanthology.org/2021.emnlp-main.26/. Referencia para conectar teoría narrativa y tareas computacionales; no se copia su contenido como dataset.
3. Amorim et al. (2024), *text2story: A Python Toolkit to Extract and Visualize Story Components of Narrative Text*, LREC-COLING 2024. https://aclanthology.org/2024.lrec-main.1369/. Referencia conceptual sobre participantes, eventos, tiempo y relaciones; no se adopta su toolkit ni dependencias.
4. Vargas et al. (2025), *Discourse annotation guideline for low-resource languages*, Natural Language Processing 31, 700–743. DOI: https://doi.org/10.1017/nlp.2024.19. Referencia para evitar pautas exclusivamente inglesas y diseñar revisión discursiva sensible a lenguas de bajos recursos; no se importa su guía como datos.
5. Chen et al. (2021), *Event-Centric Natural Language Processing*, ACL Tutorials. https://aclanthology.org/2021.acl-tutorials.2/. Referencia conceptual sobre estructura interna de eventos, participantes, correferencia, temporalidad y causalidad; no se incorpora código ni modelos.
6. *A survey on narrative extraction from textual data* (2022), Artificial Intelligence Review. DOI: https://doi.org/10.1007/s10462-022-10338-7. Referencia para separar detección de expresiones temporales, normalización, relación de eventos y construcción de cronologías.

## Aplicación inmediata al trabajo en paralelo

- **Personajes/identidad:** reforzar los expedientes longitudinales para distinguir identidad confirmada, candidato, homónimo y cambio de denominación; exigir evidencia en cada capítulo.
- **Conocimiento/memoria:** revisar el puente diálogo→adquisición para que transmisión explícita, adquisición compatible y causalidad sean resultados distintos.
- **Referencias/diálogo:** ampliar cobertura de discurso indirecto y referencias descriptivas sin asumir que un pronombre o una forma nominal tiene antecedente único.
- **Acontecimientos/tiempo:** conectar orden editorial con cronología diegética solo mediante relaciones explícitas; añadir casos de retrospección y cronologías alternativas.
- **Causalidad/contradicciones:** integrar evidencia de ambos extremos y separar contradicción factual, perspectiva divergente y cambio temporal válido.
- **Coherencia global:** ejecutar pruebas de obra multi-documento con cambios de revisión y preservar las interpretaciones anteriores.
- **Evaluación 30/97:** conservar el aislamiento exacto por variante; publicar `not-evaluated` donde falte gold humano independiente.

## Estado y límites

Esta revisión no cambia el estado de aceptación: la evaluación independiente humana de 30 idiomas/97 variantes sigue pendiente según los registros del proyecto. No se ha descargado, leído, almacenado ni procesado ningún corpus externo para esta tarea. No se ha entrenado ningún modelo. Las referencias solo orientan decisiones de diseño original.
